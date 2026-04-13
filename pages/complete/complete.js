Page({
  data: {
    headline: '',
    body:     ''
  },

  canvas: null,
  rafId:  null,

  onLoad() {
    const t = getApp().globalData.talismanData;
    if (t) {
      this.setData({ headline: t.headline, body: t.body });
    }
    wx.nextTick(() => this.initParticles());
  },

  initParticles() {
    const info = wx.getWindowInfo();
    const W    = info.windowWidth;
    const H    = info.windowHeight;
    const dpr  = info.pixelRatio;

    const query = wx.createSelectorQuery();
    query.select('#fx-canvas')
      .fields({ node: true, size: true })
      .exec(res => {
        if (!res[0]) return;
        const canvas = res[0].node;
        canvas.width  = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        this.canvas = canvas;
        this.runParticles(ctx, W, H);
      });
  },

  runParticles(ctx, W, H) {
    const COLS = ['#ffd700','#ffaa00','#ff6600','#ffffff','#ffcc44','#ff9900'];
    const pts  = Array.from({ length: 60 }, () => ({
      x:     Math.random() * W,
      y:     H + Math.random() * 60,
      vy:    -(Math.random() * 48 + 18),
      vx:    (Math.random() - 0.5) * 18,
      life:  Math.random() * 0.8 + 0.2,
      decay: Math.random() * 0.18 + 0.08,
      size:  Math.random() * 4 + 1.4,
      color: COLS[Math.floor(Math.random() * COLS.length)]
    }));

    const loop = () => {
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        p.x    += p.vx * 0.016;
        p.y    += p.vy * 0.016;
        p.life -= p.decay * 0.016;
        if (p.life <= 0) {
          p.x = Math.random() * W; p.y = H + 10; p.life = 1;
        }
        ctx.globalAlpha = p.life * 0.82;
        ctx.fillStyle   = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      this.rafId = this.canvas.requestAnimationFrame(loop);
    };
    this.rafId = this.canvas.requestAnimationFrame(loop);
  },

  onRestart() {
    wx.reLaunch({ url: '/pages/home/home' });
  },

  onShare() {
    const t = getApp().globalData.talismanData;
    wx.showShareMenu({ withShareTicket: false });
    wx.showToast({ title: '截图分享给好友吧 🎉', icon: 'none', duration: 2000 });
  },

  onShareAppMessage() {
    const t = getApp().globalData.talismanData;
    return {
      title:    `我完成了${t?.name}仪式！${t?.headline}`,
      path:     '/pages/home/home',
      imageUrl: ''
    };
  },

  onUnload() {
    // Animation will stop when page is destroyed
  }
});
