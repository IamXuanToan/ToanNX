/**
 * Đặt toàn bộ mốc cảnh trên cùng mặt đất, dành khoảng thở giữa người và thú cưng.
 *
 * @param width - Chiều rộng CSS của khung cảnh.
 * @param height - Chiều cao CSS của khung cảnh.
 * @returns Các mốc dùng chung cho nét vẽ, đường đi và nhà ở.
 */
export function getSceneLayout(width: number, height: number) {
  const groundBaseY = height - 38;
  const treeBaseX = Math.max(width * 0.095, 95);
  const cottageW = 155;
  const cottageX = width - cottageW - 25;
  const dogHouseX = cottageX - 86;
  const catCondoX = dogHouseX - 68;
  const pondX = Math.max(treeBaseX + 135, width * 0.25);
  return {
    groundBaseY,
    treeBaseX,
    cottageW,
    cottageX,
    cottageY: groundBaseY - 6,
    dogHouseX,
    dogHouseY: groundBaseY - 4,
    catCondoX,
    catCondoY: groundBaseY - 4,
    pondX,
    pondY: groundBaseY + 12,
    pondRadiusX: Math.min(65, width * 0.07),
    pondRadiusY: 17,
    treeScale: Math.min(0.84, (height - 38) / 520),
  };
}
