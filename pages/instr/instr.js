Page({
  data: {
    drawPath: '',
    name:     '',
    mantra:   ''
  },
  onLoad() {
    const app = getApp();
    const t   = app.globalData.talismanData;
    this.setData({
      drawPath: app.globalData.userDrawPath,
      name:     t.name,
      mantra:   t.mantra
    });
  },
  onStartBurn() {
    wx.navigateTo({ url: '/pages/burn/burn' });
  }
});
