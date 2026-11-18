const {
  platform,
  uniPlatform,
  ua,
  deviceType,
  miniProgram: { envVersion } = {},
} = uni.getSystemInfoSync();

/**
 * @description 是否手机设备（deviceType 为 phone；pad/pc 不算）
 */
const isMobile = deviceType === "phone";

/**
 * @description 是否dev模式
 */
const isDev = process.env.NODE_ENV === "development";

/**
 * @description 是否小程序开发工具
 */
const isDevtool = platform === "devtools" || ua?.includes?.("devtool");

/**
 * @description 是否 build 模式
 */
const isBuild = process.env.NODE_ENV === "production";

/**
 * @description 是否是小程序平台
 */
const isMp = uniPlatform.startsWith("mp-");

/**
 * @description 是否网页平台
 */
const isWeb = uniPlatform.startsWith("h5") || uniPlatform.startsWith("web");

/**
 * @description 睡眠函数
 * @param {number} time 睡眠时间
 */
const sleep = async (time = 0) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve();
    }, time);
  });
};

/**
 * @description 是否 undefined 类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isUndef = (value) => value === undefined;

/**
 * @description 是否 String 类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isStr = (value) => {
  return typeof value === "string";
};

/**
 * @description 是否 Boolean 类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isBool = (value) => typeof value === "boolean";

/**
 * @description 判断数据是否是 ValidString 类型，即非空字符类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isValidStr = (value) => isStr(value) && value !== "";

/**
 * @description 是否 Array 类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isArr = (value) => Array.isArray(value);

/**
 * @description 是否 Object 类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isObj = (value) => typeof value === "object" && value !== null;

/**
 * @description 是否 Function 类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isFunc = (value) => typeof value === "function";

/**
 * @description 是否 Number 类型
 * @param {any} value 目标数据
 * @returns {boolean}
 */
const isValidNum = (value) => typeof value === "number" && !Number.isNaN(value);

/**
 * @description 从对象中提取指定键值对
 * @param {object} obj 目标对象
 * @param {array} keys 目标键值对
 * @returns {object} 提取后的对象
 */
const pick = (obj, keys) => {
  const res = {};
  for (const key of keys) {
    const v = obj[key];
    if (v !== undefined) res[key] = v;
  }
  return res;
};

/**
 * @description 从对象中排除指定键，返回其余键值对的新对象（与 pick 互补）
 * @param {object} obj 目标对象
 * @param {array} keys 要排除的键
 * @returns {object} 排除后的新对象
 */
const omit = (obj, keys) => {
  const res = { ...obj };
  for (const key of keys) {
    delete res[key];
  }
  return res;
};

/**
 * @description 深拷贝纯数据（按值快照；函数按引用共享；支持循环引用）
 * 支持 Date/RegExp/ArrayBuffer/TypedArray/DataView/Map/Set；
 * File/Blob 为不可变对象，按引用共享
 * 用于响应数据、日志、mock 数据等纯数据场景，访问器会被读取成普通值
 * @param {any} obj 目标数据
 * @param {WeakMap} [seen] 循环引用记录（内部用）
 * @returns {any} 拷贝后的数据
 */
const deepClone = (obj, seen = new WeakMap()) => {
  if (obj === null || typeof obj !== "object") return obj;
  if (seen.has(obj)) return seen.get(obj); // 循环引用兜底
  if (obj instanceof Date) return new Date(obj);
  if (obj instanceof RegExp) return new RegExp(obj);

  // ArrayBuffer：复制独立内存
  if (typeof ArrayBuffer !== "undefined") {
    if (obj instanceof ArrayBuffer) return obj.slice(0);

    // TypedArray / DataView：按当前视图范围复制，避免共享底层 buffer
    if (ArrayBuffer.isView(obj)) {
      if (obj instanceof DataView) {
        return new DataView(
          obj.buffer.slice(obj.byteOffset, obj.byteOffset + obj.byteLength),
        );
      }
      return new obj.constructor(obj);
    }
  }

  // File/Blob 不可变，直接共享引用；File 需要保留 name/lastModified，不能转成普通 Blob
  if (typeof File !== "undefined" && obj instanceof File) return obj;
  if (typeof Blob !== "undefined" && obj instanceof Blob) return obj;

  // Map/Set：递归拷贝键值，循环引用由 seen 兜底
  if (typeof Map !== "undefined" && obj instanceof Map) {
    const copy = new Map();
    seen.set(obj, copy);
    for (const [key, value] of obj) {
      copy.set(deepClone(key, seen), deepClone(value, seen));
    }
    return copy;
  }
  if (typeof Set !== "undefined" && obj instanceof Set) {
    const copy = new Set();
    seen.set(obj, copy);
    for (const value of obj) {
      copy.add(deepClone(value, seen));
    }
    return copy;
  }

  const copy = Array.isArray(obj) ? [] : {};
  seen.set(obj, copy);
  for (const key of Object.keys(obj)) {
    copy[key] = deepClone(obj[key], seen);
  }
  return copy;
};

/**
 * @description 解析配置值：函数类型执行取值，其余类型原样返回
 * 仅用于明确支持函数形式的配置字段，避免误调用生命周期钩子等函数
 * @param {any} value 配置值
 * @returns {any} 配置值
 */
const resolveConfig = (value) => (isFunc(value) ? value() : value);

/**
 * @description 检查网络状态
 */
const checkNetwork = () => {
  return new Promise((resolve, reject) => {
    uni.getNetworkType({
      success(res) {
        // 明确断网才拦截；wifi/4g/2g/unknown 等均视为有网
        if (res.networkType === "none") {
          reject();
        } else {
          resolve();
        }
      },
      fail() {
        // 查询网络状态失败时按有网处理，避免误拦截请求
        resolve();
      },
    });
  });
};

/**
 * @description 打印请求
 * @param {any} response 请求返回数据
 */
const printRequest = ({ request, response }) => {
  //  打印开关关闭时，不打印任何信息
  if (!request.print) return;

  // 深拷贝隔离后续对 request/response 引用修改，导致打印出来不是原始数据
  request = deepClone(request);
  response = deepClone(response);

  // 前缀标识
  let prefixArr = [];
  if (response.rewriteHit) {
    prefixArr.push("Rewrite");
  }
  if (request.header?.proxy) {
    prefixArr.push("proxy");
  }
  if (response.mockHit) {
    prefixArr.push("Mock");
  }
  if (response.cacheHit) {
    prefixArr.push("Cache");
  }

  let prefix = prefixArr.join("/");
  if (prefix) prefix = `<${prefix}> `;

  // 颜色
  const styles = {
    red: "#FF0030",
    green: "#00FF80",
  };
  const styleKey = response.status ? "green" : "red";
  const color = styles?.[styleKey];

  // 请求标题
  const title = `${prefix}${request.name || "unknown"}`;

  // 复制内容
  const copyRewrite = JSON.stringify({
    enable: true,
    match: request.apiUrl,
    target: "http://127.0.0.1:8080",
  });
  const copyMock = JSON.stringify({
    enable: true,
    url: request.apiUrl,
    method: request.method,
    duration: 500,
    ...pick(response, ["errCode", "errMsg", "status", "data"]),
  });

  // 标题样式
  const cssTitle = `font-weight: bold; color: ${color};font-size: 18px;`;
  // 键值样式
  const cssKey = `font-weight: bold; color: ${color};`;

  if (isMobile && !isDevtool) {
    console["log"](`%c ${title}`, cssTitle, {
      Request: request,
      Response: response,
    });
  } else {
    console.groupCollapsed(`%c${title}`, cssTitle);
    console["log"](`%cRequest:`, cssKey, request);
    console["log"](`%cResponse:`, cssKey, response);
    console.groupCollapsed(`%cCopies`, cssKey);

    console.groupCollapsed(`rewrite`);
    console["log"](copyRewrite);
    console.groupEnd();

    console.groupCollapsed(`mock`);
    console["log"](copyMock);
    console.groupEnd();

    console.groupEnd();
    console.groupEnd();
  }
};

/**
 * @description 递归构建 api 服务树：支持命名空间无限嵌套
 * @param {object} instance 请求实例（提供 request / getUrl 方法）
 * @returns {object} api 服务树
 */
const buildApiService = (instance) => {
  const apiServ = {};

  // 绑定实例方法，避免脱绑调用丢失 this（request/getUrl 内部都依赖实例上下文）
  const { apiConfig, request, getUrl } = instance;
  const requestBound = request.bind(instance);
  const getUrlBound = getUrl.bind(instance);

  // path 记录命名空间路径（如 "valueOf"），用于生成接口全名（如 "valueOf.getValueByKey1"）
  const buildService = (apiConfig, target, path = "") => {
    for (const item of apiConfig) {
      const { name, namespace, children } = item;

      // 命名空间分组
      if (isValidStr(namespace)) {
        if (target[namespace] !== undefined) {
          isDev &&
            console.error(
              `[uni-x-request] 接口命名空间 "${namespace}" 重名，请调整！`,
            );
          continue;
        }
        target[namespace] = {};
        if (isArr(children)) {
          buildService(
            children,
            target[namespace],
            path ? `${path}.${namespace}` : namespace,
          );
        }
        continue;
      }

      // 普通接口
      if (isValidStr(name)) {
        if (target[name] !== undefined) {
          isDev &&
            console.error(
              `[uni-x-request] 接口方法 "${path ? `${path}.${name}` : name}" 重名，请调整！`,
            );
          continue;
        }
        // 普通接口方法
        target[name] = (immediateOptions) => {
          // 合并定义请求配置和即时请求配置，得到最终请求配置
          const options = { ...item, ...immediateOptions };
          // 命名空间下的接口记录命名空间路径（一层如 "namespace1"，两层如 "namespace1.namespace2"，以此类推）
          // abort 注册表会据此生成接口全名（namespace.name）作为 key
          if (path) options.namespace = path;
          return requestBound(options);
        };
        // 获取处理后的请求 url
        target[name].getUrl = (immediateOptions) => {
          // 合并定义请求配置和即时请求配置，得到最终请求配置
          const options = { ...item, ...immediateOptions };
          // 与请求入口保持一致，记录命名空间路径
          if (path) options.namespace = path;
          return getUrlBound(options);
        };
      }
    }
  };

  buildService(apiConfig, apiServ);
  return apiServ;
};

// ==================== 导出 ====================

export {
  isMobile,
  isDev,
  isDevtool,
  isBuild,
  isMp,
  isWeb,
  sleep,
  isUndef,
  isStr,
  isBool,
  isValidStr,
  isArr,
  isObj,
  isFunc,
  isValidNum,
  pick,
  omit,
  deepClone,
  resolveConfig,
  checkNetwork,
  printRequest,
  buildApiService,
};
