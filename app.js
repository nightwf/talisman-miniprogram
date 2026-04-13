App({
  globalData: {
    talismanData: null,
    userDrawPath: '',
    windowWidth: 375,
    windowHeight: 667,
    pixelRatio: 2
  },
  onLaunch() {
    const info = wx.getWindowInfo();
    this.globalData.windowWidth  = info.windowWidth;
    this.globalData.windowHeight = info.windowHeight;
    this.globalData.pixelRatio   = info.pixelRatio;
  }
});
