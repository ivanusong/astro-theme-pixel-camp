// 营地的全部锚点集中在这里：谁站在哪、帐篷朝哪、树长在哪。
// 其它模块只从这里取位置，避免同一个坐标散落在多个文件里。
export const CAMP = {
  fire: { x: 0, z: 0 },
  woodpile: { x: 1.56, z: 1.48, yaw: -0.52 },
  seat: { x: -2.75, z: 0.75 },
  dog: { x: 3.6, z: 1.5 },
  tent: { x: 0, z: -3.6, yaw: 0 }, // 摆正，门朝火堆
  // 画架站在帐篷右侧的平地上：再往后 ~20cm，后腿就会伸进土丘的台阶里
  easel: { x: 2.05, z: -2.4 },
  // 背包放在座位左端外侧，留出一拳的空隙：贴着座位但不穿模，也不挡人物与咖啡杯。
  gear: { x: -2.31, z: 1.98, yaw: 0.55 },
};

export const TREES = [
  { x: -4.5, z: 1.5, h: 5 },
  { x: 3.5, z: -3.5, h: 6 },
  { x: -3.5, z: -3.5, h: 4 },
  { x: 5.6, z: -1.9, h: 4 },
];

// 从帐篷门口通往火堆的踏石，左右略作错位。
// 门口门槛（z≈-2.25）到石圈外沿（z≈-1.22）只有一米，两块刚好；
// 再多一块或再放大，就会同时压到门槛和火圈。
export const PATH_STONES = [
  { x: -0.08, z: -1.95, rot: 0.2, size: 0.46, h: 0.075 },
  { x: 0.1, z: -1.52, rot: -0.15, size: 0.4, h: 0.065 },
];

// 画板同样朝向火堆：挪画架时只改 x/z，yaw 自动跟随
CAMP.easel.yaw = Math.atan2(CAMP.fire.x - CAMP.easel.x, CAMP.fire.z - CAMP.easel.z);

export const faceYaw = Math.atan2(CAMP.fire.x - CAMP.seat.x, CAMP.fire.z - CAMP.seat.z);
export const dogYaw = Math.atan2(CAMP.fire.x - CAMP.dog.x, CAMP.fire.z - CAMP.dog.z);

// 露营者 手里的烤鱼要悬在火堆近侧；这个距离由座位到火堆的直线距离推出来
export const fireFromSeat = Math.hypot(CAMP.fire.x - CAMP.seat.x, CAMP.fire.z - CAMP.seat.z);