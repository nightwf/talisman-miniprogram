Page({
  data: {
    burnW:         180,
    burnH:         297,
    progress:      0,
    progressLabel: '准备开始念咒...',
    isSpeaking:    false,
    micLabel:      '🎤 准备中...',
    showHoldBtn:   false,
    mantra:        ''
  },

  canvas:         null,
  ctx:            null,
  dpr:            1,
  userImage:      null,
  recorderMgr:    null,
  burnRaf:        null,
  lastTs:         null,
  burnProgress:   0,
  speakAccum:     0,
  TOTAL_SEC:      15,
  isSpeaking:     false,
  fireParticles:  [],
  micMode:        true,

  onLoad() {
    const app  = getApp();
    const winW = app.globalData.windowWidth;
    const winH = app.globalData.windowHeight;
    this.dpr   = app.globalData.pixelRatio;

    const t = app.globalData.talismanData;
    this.setData({ mantra: t ? t.mantra : '' });

    // Compute burn canvas size
    const maxW  = Math.floor(winW * 0.7);
    const maxH  = Math.floor(winH * 0.52);
    const ratio = 1.65; // paper aspect ratio
    let burnW, burnH;
    if (maxW / maxH > 1 / ratio) {
      burnH = maxH; burnW = Math.floor(maxH / ratio);
    } else {
      burnW = maxW; burnH = Math.floor(maxW * ratio);
    }
    this.setData({ burnW, burnH });

    wx.nextTick(() => this.initBurnCanvas(burnW, burnH));
  },

  initBurnCanvas(W, H) {
    const dpr   = this.dpr;
    const query = wx.createSelectorQuery();
    query.select('#burn-canvas')
      .fields({ node: true, size: true })
      .exec(res => {
        if (!res[0]) return;
        const canvas = res[0].node;
        canvas.width  = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        this.canvas = canvas;
        this.ctx    = ctx;

        // Load user drawing image
        const img = canvas.createImage();
        img.src = getApp().globalData.userDrawPath;
        img.onload = () => {
          this.userImage = img;
          this.ctx.drawImage(img, 0, 0, W, H);
          this.initMic();
        };
        img.onerror = () => {
          // Fallback if image fails
          this.initMic();
        };
      });
  },

  initMic() {
    wx.authorize({
      scope: 'scope.record',
      success: () => {
        this.micMode = true;
        this.setData({ micLabel: '🎤 对准麦克风大声念咒' });
        this.startRecorder();
        this.startBurnLoop();
      },
      fail: () => {
        this.micMode = false;
        this.setData({ micLabel: '（无麦克风，请长按按钮）', showHoldBtn: true });
        this.startBurnLoop();
      }
    });
  },

  startRecorder() {
    const recMgr = wx.getRecorderManager();
    this.recorderMgr = recMgr;

    recMgr.onFrameRecorded(({ frameBuffer }) => {
      const data = new Int16Array(frameBuffer);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const rms = Math.sqrt(sum / data.length);
      this.isSpeaking = rms > 300;
    });

    recMgr.onStop(() => { this.isSpeaking = false; });
    recMgr.onError(() => {
      this.micMode = false;
      this.setData({ micLabel: '（无麦克风，请长按按钮）', showHoldBtn: true });
    });

    recMgr.start({
      sampleRate:       16000,
      numberOfChannels: 1,
      encodeBitRate:    48000,
      format:           'pcm',
      frameSize:        1
    });
  },

  startBurnLoop() {
    this.lastTs = null;
    this.burnRaf = this.canvas.requestAnimationFrame(this.burnLoop.bind(this));
  },

  burnLoop(ts) {
    if (!this.lastTs) this.lastTs = ts;
    const dt = Math.min((ts - this.lastTs) / 1000, 0.08);
    this.lastTs = ts;

    const speaking = this.isSpeaking;

    // Update UI
    const micLabel = speaking
      ? '🔥 念咒中... 继续！'
      : (this.micMode ? '🎤 大声念咒，符咒才会燃烧' : '（无麦克风，请长按按钮）');
    this.setData({ isSpeaking: speaking, micLabel });

    if (speaking && this.burnProgress < 1) {
      this.speakAccum   += dt;
      this.burnProgress  = Math.min(this.speakAccum / this.TOTAL_SEC, 1);
    }

    const pct = Math.floor(this.burnProgress * 100);
    const rem = Math.max(0, Math.ceil(this.TOTAL_SEC - this.speakAccum));
    let label;
    if (this.burnProgress >= 1)    label = '符咒燃尽！';
    else if (speaking)             label = `还需 ${rem} 秒...`;
    else if (this.burnProgress > 0) label = '停下了！继续念咒';
    else                           label = '对准麦克风开始念';

    this.setData({ progress: pct, progressLabel: label });

    this.drawBurnFrame(dt, speaking);

    if (this.burnProgress >= 1) {
      setTimeout(() => { this.cleanup(); this.goComplete(); }, 1400);
      return;
    }
    this.burnRaf = this.canvas.requestAnimationFrame(this.burnLoop.bind(this));
  },

  drawBurnFrame(dt, speaking) {
    const ctx  = this.ctx;
    const W    = this.data.burnW;
    const H    = this.data.burnH;
    const prog = this.burnProgress;
    const burnLine = H * (1 - prog);

    ctx.clearRect(0, 0, W, H);

    // Draw unburned talisman (clip above burn line)
    if (this.userImage) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, burnLine); ctx.clip();
      ctx.drawImage(this.userImage, 0, 0, W, H);
      ctx.restore();
    }

    // Ash area
    if (prog > 0) {
      const ag = ctx.createLinearGradient(0, burnLine, 0, H);
      ag.addColorStop(0, 'rgba(15,5,0,0.96)');
      ag.addColorStop(1, 'rgba(5,1,0,0.8)');
      ctx.fillStyle = ag;
      ctx.fillRect(0, burnLine, W, H - burnLine);

      ctx.fillStyle = 'rgba(50,30,10,0.45)';
      for (let i = 0; i < 100; i++) {
        const ax = (i * 137.5) % W;
        const ay = burnLine + ((i * 83.7) % (H - burnLine + 1));
        if (Math.sin(i * 4.1 + prog * 8) < 0.25) {
          ctx.beginPath(); ctx.arc(ax, ay, 1.1, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Ember glow at burn line
    if (prog > 0.01 && prog < 1) {
      const eg = ctx.createLinearGradient(0, burnLine - 10, 0, burnLine + 16);
      eg.addColorStop(0,   'rgba(255,180,0,0)');
      eg.addColorStop(0.4, 'rgba(255,90,0,0.5)');
      eg.addColorStop(1,   'rgba(30,10,0,0)');
      ctx.fillStyle = eg;
      ctx.fillRect(0, burnLine - 10, W, 26);
    }

    // Fire particles
    if (speaking && prog < 1) this.spawnFire(burnLine, W);
    this.drawFire(ctx, dt, speaking);
  },

  spawnFire(burnLine, W) {
    for (let i = 0; i < 4; i++) {
      this.fireParticles.push({
        x:     W * 0.12 + Math.random() * W * 0.76,
        y:     burnLine + Math.random() * 8,
        vx:    (Math.random() - 0.5) * 58,
        vy:    -(Math.random() * 78 + 42),
        life:  1,
        decay: Math.random() * 0.9 + 0.5,
        size:  Math.random() * 11 + 5
      });
    }
    if (this.fireParticles.length > 110)
      this.fireParticles = this.fireParticles.slice(-110);
  },

  drawFire(ctx, dt, speaking) {
    this.fireParticles = this.fireParticles.filter(p => p.life > 0);
    this.fireParticles.forEach(p => {
      p.x  += p.vx * dt;
      p.y  += p.vy * dt;
      p.vy += 20;
      p.vx *= 0.97;
      p.life -= p.decay * dt * (speaking ? 1 : 3.5);
      if (p.life <= 0) return;

      const t  = 1 - p.life;
      let rr = 255, gg = 0;
      if      (t < 0.25) gg = Math.floor(255 * (1 - t / 0.25));
      else if (t < 0.65) rr = Math.floor(255 * (1 - (t - 0.25) / 0.4 * 0.35));
      else               rr = Math.floor(185 * (1 - (t - 0.65) / 0.35));

      ctx.globalAlpha = p.life * 0.72;
      const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      gr.addColorStop(0,    `rgb(255,${Math.max(gg, 155)},70)`);
      gr.addColorStop(0.45, `rgb(${rr},${gg},0)`);
      gr.addColorStop(1,    'transparent');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });
  },

  // Hold button fallback
  onHoldStart() { this.isSpeaking = true; },
  onHoldEnd()   { this.isSpeaking = false; },

  cleanup() {
    if (this.recorderMgr) {
      try { this.recorderMgr.stop(); } catch (e) {}
      this.recorderMgr = null;
    }
  },

  goComplete() {
    wx.redirectTo({ url: '/pages/complete/complete' });
  },

  onUnload() {
    this.cleanup();
  }
});
