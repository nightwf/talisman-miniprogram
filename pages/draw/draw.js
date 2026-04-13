Page({
  data: {
    cssW: 0,
    cssH: 0
  },

  canvas: null,
  ctx: null,
  dpr: 1,
  cssW: 0,
  cssH: 0,
  isDrawing: false,
  lastPt: null,
  drawPoints: [],
  hasDrawn: false,

  onLoad() {
    const app = getApp();
    const winW = app.globalData.windowWidth;
    this.dpr   = app.globalData.pixelRatio;

    const cssW = Math.min(240, Math.floor(winW * 0.72));
    const cssH = Math.floor(cssW * 1.65);
    this.cssW = cssW;
    this.cssH = cssH;
    this.setData({ cssW, cssH });

    wx.nextTick(() => this.initCanvas());
  },

  initCanvas() {
    const query = wx.createSelectorQuery();
    query.select('#paper-canvas')
      .fields({ node: true, size: true })
      .exec(res => {
        if (!res[0]) return;
        const canvas = res[0].node;
        const dpr = this.dpr;
        canvas.width  = this.cssW * dpr;
        canvas.height = this.cssH * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        this.canvas = canvas;
        this.ctx    = ctx;
        this.drawPaper();
      });
  },

  drawPaper() {
    const ctx = this.ctx;
    const W = this.cssW, H = this.cssH;

    // Paper gradient
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0,   '#f5dc6a');
    g.addColorStop(0.5, '#ecc840');
    g.addColorStop(1,   '#d8b028');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Grain lines
    ctx.strokeStyle = 'rgba(0,0,0,0.035)';
    ctx.lineWidth = 0.6;
    for (let y = 0; y < H; y += 7) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Outer border
    ctx.strokeStyle = '#7a3a00'; ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.strokeStyle = '#9a5010'; ctx.lineWidth = 0.8;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    // Top 符 character
    ctx.fillStyle = '#5a2000';
    ctx.font = `bold ${Math.floor(W * 0.14)}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('符', W / 2, H * 0.07);

    // Corner marks
    [[12, 12], [W - 12, 12], [12, H - 12], [W - 12, H - 12]].forEach(([x, y]) => {
      ctx.fillStyle = 'rgba(120,50,0,0.3)';
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    });

    // Bottom seal
    ctx.fillStyle = 'rgba(160,20,0,0.1)';
    ctx.beginPath(); ctx.arc(W / 2, H * 0.91, W * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#aa1800'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#aa1800';
    ctx.font = `bold ${Math.floor(W * 0.1)}px serif`;
    ctx.fillText('印', W / 2, H * 0.91);
  },

  onTouchStart(e) {
    this.isDrawing = true;
    const t = e.touches[0];
    this.lastPt    = { x: t.x, y: t.y };
    this.drawPoints = [this.lastPt];
  },

  onTouchMove(e) {
    if (!this.isDrawing || !this.ctx) return;
    const t  = e.touches[0];
    const pt = { x: t.x, y: t.y };
    this.onDraw(pt);
    this.lastPt = pt;
    this.hasDrawn = true;
  },

  onTouchEnd() {
    this.isDrawing = false;
    this.lastPt    = null;
  },

  onDraw(pt) {
    if (!this.lastPt) return;
    const ctx  = this.ctx;
    const dx   = pt.x - this.lastPt.x;
    const dy   = pt.y - this.lastPt.y;
    const spd  = Math.sqrt(dx * dx + dy * dy);
    const w    = Math.max(1.5, Math.min(7, 18 / (spd + 1) + 1.5));

    ctx.strokeStyle = 'rgba(22,8,0,0.88)';
    ctx.lineWidth   = w;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';

    this.drawPoints.push(pt);
    const pts = this.drawPoints;
    if (pts.length >= 3) {
      const p0 = pts[pts.length - 3];
      const p1 = pts[pts.length - 2];
      const p2 = pt;
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      ctx.beginPath();
      ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
      ctx.quadraticCurveTo(p1.x, p1.y, mx, my);
      ctx.stroke();
    }
  },

  onClear() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.cssW, this.cssH);
    this.drawPaper();
    this.drawPoints = [];
    this.lastPt     = null;
    this.hasDrawn   = false;
  },

  onDone() {
    if (!this.hasDrawn) {
      wx.showToast({ title: '请先在符纸上写下你的符文 ✍️', icon: 'none', duration: 2000 });
      return;
    }
    wx.showLoading({ title: '感知符文中...' });
    wx.canvasToTempFilePath({
      canvas: this.canvas,
      success: res => {
        getApp().globalData.userDrawPath = res.tempFilePath;
        wx.hideLoading();
        wx.navigateTo({ url: '/pages/analyze/analyze' });
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '出错了，请重试', icon: 'none' });
      }
    });
  }
});
