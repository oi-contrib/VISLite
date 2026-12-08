/**
 * 初始化配置（浅合并，会修改并返回 defaultOption）
 */
export interface initOptionType {
    (setOption: any, defaultOption: any): any
}

/**
 * 合并配置（深合并，会修改并返回 oldOption）
 */
export interface mergeOptionType {
    (oldOption: any, newOption: any): any
}