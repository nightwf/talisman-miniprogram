const TALISMANS = [
  {
    name: '摸鱼符',
    scene: '老板今天不来公司',
    mantra: '"老板消失  老板消失  老板消失"',
    headline: '摸鱼自由已到账',
    body: '恭喜！今日老板有事外出\n今天随便摸，没人管你'
  },
  {
    name: '桃花符',
    scene: 'TA今天会主动跟你说话',
    mantra: '"看我看我  快看我"',
    headline: '桃花运已开启',
    body: '恭喜！今日你气场全开\nTA已经注意到你了'
  },
  {
    name: '彩票符',
    scene: '今天买彩票必中一注',
    mantra: '"来来来  中奖号码快来"',
    headline: '财神已点名你',
    body: '恭喜！今日彩票财神到访\n惊喜正在路上赶来'
  },
  {
    name: '外卖符',
    scene: '外卖准时到达还多送小菜',
    mantra: '"快点快点  再快点"',
    headline: '外卖小哥已收到信号',
    body: '恭喜！今日外卖小哥\n与你心意完全相通'
  },
  {
    name: '会议符',
    scene: '今天的会议全部取消',
    mantra: '"取消取消  快取消"',
    headline: '会议室已对你永久关闭',
    body: '恭喜！今日会议全部取消\n时间完全属于你'
  },
  {
    name: '消息符',
    scene: '暗恋的人今天回复你消息',
    mantra: '"回我回我  快回我"',
    headline: 'TA已在回复中',
    body: '恭喜！今日TA的手指\n已被你的心意牵引'
  }
];

const ANALYZE_MSGS = [
  '正在感知符文能量...',
  '分析笔势走向...',
  '匹配天机数据库...',
  '解读墨迹气场...',
  '即将揭晓...'
];

function randomTalisman() {
  return TALISMANS[Math.floor(Math.random() * TALISMANS.length)];
}

module.exports = { TALISMANS, ANALYZE_MSGS, randomTalisman };
