const { ANALYZE_MSGS, randomTalisman } = require('../../utils/talismans');

Page({
  data: {
    drawPath:     '',
    previewW:     180,
    previewH:     297,
    currentMsg:   ANALYZE_MSGS[0],
    revealed:     false,
    talismanName: '',
    talismanScene:''
  },

  scanCanvas: null,
  scanCtx:    null,
  msgTimer:   null,
  rafTimer:   null,
  msgIdx:     0,

  onLoad() {
    const app     = getApp();
    const drawPath = app.globalData.userDrawPath;
    const winW    = app.globalData.windowWidth;
    const previewW = Math.floor(Math.min(winW * 0.55, 200));
    const previewH = Math.floor(previewW * 1.65);

    this.setData({ drawPath, previewW, previewH });

    // Pick talisman now
    const t = randomTalisman();
    app.globalData.talismanData = t;

    wx.nextTick(() => this.initScanCanvas(previewW, previewH));
  },

  initScanCanvas(W, H) {
    const dpr = getApp().globalData.pixelRatio;
    const query = wx.createSelectorQuery();
    query.select('#scan-canvas')
      .fields({ node: true, size: true })
      .exec(res => {
        if (!res[0]) return;
        const canvas = res[0].node;
        canvas.width  = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        this.scanCanvas = canvas;
        this.scanCtx    = ctx;
        this.runScan(W, H);
      });
  },

  runScan(W, H) {
    const DURATION = 2800;
    const startTime = Date.now();

    // Rotate analyze messages
    this.msgTimer = setInterval(() => {
      this.msgIdx = (this.msgIdx + 1) % ANALYZE_MSGS.length;
      this.setData({ currentMsg: ANALYZE_MSGS[this.msgIdx] });
    }, 600);

    const loop = () => {
      const t = Math.min((Date.now() - startTime) / DURATION, 1);
      const scanY = t * H;
      const ctx   = this.scanCtx;

      ctx.clearRect(0, 0, W, H);

      // Glow above scan line
      const sg = ctx.createLinearGradient(0, scanY - 30, 0, scanY + 6);
      sg.addColorStop(0,   'rgba(100,200,255,0)');
      sg.addColorStop(0.7, 'rgba(100,200,255,0.45)');
      sg.addColorStop(1,   'rgba(100,200,255,0.7)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, scanY - 30, W, 36);

      // Bright line
      ctx.fillStyle = 'rgba(150,230,255,0.9)';
      ctx.fillRect(0, scanY, W, 2);

      if (t < 1) {
        this.rafTimer = this.scanCanvas.requestAnimationFrame(loop);
      } else {
        clearInterval(this.msgTimer);
        ctx.clearRect(0, 0, W, H);
        this.showResult();
      }
    };

    this.rafTimer = this.scanCanvas.requestAnimationFrame(loop);
  },

  showResult() {
    const t = getApp().globalData.talismanData;
    this.setData({
      revealed:      true,
      talismanName:  t.name,
      talismanScene: t.scene
    });
    // Auto navigate to instructions after 2s
    setTimeout(() => {
      wx.navigateTo({ url: '/pages/instr/instr' });
    }, 2000);
  },

  onUnload() {
    clearInterval(this.msgTimer);
  }
});
