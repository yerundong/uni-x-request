import { isArr, isFunc, deepClone } from "./utils";

/**
 * @description 处理 mock 请求
 * @param {object} request 请求配置
 * @param {array} mockConfig mock 配置项
 * @returns {object | undefined} 命中的 mock 响应，未命中返回 undefined
 */
const getMockResponse = async (request, mockConfig) => {
  // 无 mock 配置项时
  if (!mockConfig?.length) return;

  let mockHitConfig;

  // 检测 mock 是否命中，主要判断 url、method 是否匹配
  for (const item of mockConfig) {
    // 未启用直接跳过；method 缺省视为匹配任意方法，已配置时需与请求 method 一致
    if (
      !item.enable ||
      (item.method &&
        request.method?.toLowerCase() !== item.method?.toLowerCase())
    ) {
      continue;
    }

    // url 支持单个字符串或字符串数组，任一命中即视为匹配
    const urls = isArr(item.url) ? item.url : [item.url];
    const isHit = urls.some((match) => new RegExp(match).test(request.url));

    if (isHit) {
      mockHitConfig = { ...item };
      // status 非 0（含缺省未配置）统一视为成功(1)；显式配置 status: 0 表示模拟失败
      if (mockHitConfig.status !== 0) mockHitConfig.status = 1;
      break;
    }
  }

  // 未命中任何 mock 配置
  if (!mockHitConfig) return;

  // 深拷贝，避免消费者修改响应数据污染 mock 配置，导致同 mock 的后续请求返回脏数据
  mockHitConfig.data = deepClone(
    isFunc(mockHitConfig.data)
      ? mockHitConfig.data(request)
      : mockHitConfig.data,
  );

  // 剥离 mock 配置的控制字段（enable），避免混入响应数据
  const mockResponse = { ...mockHitConfig, mockHit: true };
  delete mockResponse.enable;

  return mockResponse;
};

// ==================== 导出 ====================

export { getMockResponse };
