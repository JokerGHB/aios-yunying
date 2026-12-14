export function creatorHubSocialPlan(platform, kinds = []) {
  if (!['kuaishou', 'xiaohongshu', 'shipinhao'].includes(platform)) return null
  if (platform === 'shipinhao' && kinds.some(kind => kind === 'following' || kind === 'fans')) {
    return {
      supported: false,
      code: 'UNSUPPORTED_SOCIAL_LIST',
      message: '视频号创作者助手当前不提供关注/粉丝明细列表接口，只能同步粉丝总数和作品数据',
    }
  }
  if (kinds.includes('messages')) {
    if (platform === 'kuaishou') return {
      supported: true,
      directions: [],
      messages: true,
      message: '\u5feb\u624b\u5f53\u524d\u6682\u4e0d\u652f\u6301\u79c1\u4fe1\u540c\u6b65',
    }
    if (platform === 'shipinhao') return {
      supported: false,
      code: 'UNSUPPORTED_SOCIAL_DATA',
      message: '视频号创作者助手暂不提供私信列表同步，请在视频号助手查看',
    }
    return {
      supported: false,
      code: 'UNSUPPORTED_SOCIAL_DATA',
      message: `${platform === 'kuaishou' ? '快手' : '小红书'}当前暂不支持私信同步`,
    }
  }
  if (platform === 'xiaohongshu' && kinds.some(kind => kind === 'following' || kind === 'fans')) {
    return {
      supported: false,
      code: 'UNSUPPORTED_SOCIAL_LIST',
      message: '小红书网页端不提供关注/粉丝列表，请在小红书 App 查看',
    }
  }
  return {
    supported: true,
    directions: kinds
      .filter(kind => kind === 'following' || kind === 'fans')
      .map(kind => ({ kind, direction: kind === 'following' ? 'following' : 'fan' })),
  }
}
