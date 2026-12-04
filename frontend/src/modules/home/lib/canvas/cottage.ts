/**
 * Vẽ nét nhà và ánh sáng tĩnh, dùng cho bộ nhớ đệm hoặc nhánh canvas phụ không khả dụng.
 *
 * @param ctx - Ngữ cảnh vẽ đích.
 * @param cottageX - Điểm neo ngang của nhà.
 * @param cottageY - Mặt đất ngay dưới nhà.
 * @param cottageW - Bề rộng nhà theo tọa độ thiết kế.
 * @param effectiveDay - Palette ngày hoặc đêm.
 */
function drawCottage(
  ctx: CanvasRenderingContext2D,
  cottageX: number,
  cottageY: number,
  cottageW: number,
  effectiveDay: boolean,
): void {
  ctx.save();
  ctx.translate(cottageX, cottageY);
  ctx.scale(0.85, 0.85);

  // 1. Bóng đổ đa tầng dưới móng nhà
  ctx.beginPath();
  ctx.ellipse(cottageW * 0.52, 7, cottageW * 0.58, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.fill();

  // 2. Chân móng xếp đá tảng tự nhiên (Stone Masonry Foundation)
  const fndH = 16;
  ctx.beginPath();
  ctx.roundRect(0, -fndH, cottageW, fndH, [0, 0, 6, 6]);
  const stoneGrad = ctx.createLinearGradient(0, -fndH, 0, 0);
  stoneGrad.addColorStop(0, effectiveDay ? "#8a7b6b" : "#322b24");
  stoneGrad.addColorStop(1, effectiveDay ? "#645749" : "#1e1914");
  ctx.fillStyle = stoneGrad;
  ctx.fill();

  // Họa tiết vân đá tảng xếp lớp
  ctx.strokeStyle = effectiveDay ? "rgba(55, 45, 35, 0.5)" : "rgba(12, 10, 8, 0.65)";
  ctx.lineWidth = 1.2;
  for (let st = 18; st < cottageW; st += 24) {
    ctx.beginPath();
    ctx.moveTo(st, -fndH);
    ctx.lineTo(st, 0);
    ctx.stroke();
  }
  for (let sl = -fndH / 2; sl < 0; sl += fndH / 2) {
    ctx.beginPath();
    ctx.moveTo(0, sl);
    ctx.lineTo(cottageW, sl);
    ctx.stroke();
  }

  // ----------------------------------------
  // 3. KHỐI GIAN CHÍNH: TẦNG 1 (MAIN HALL - GROUND FLOOR)
  // ----------------------------------------
  const mainLeft = 45;
  const mainW = cottageW - mainLeft;
  const floor1H = 58;
  const floor1Y = -fndH - floor1H;

  // Tường gạch thẻ đất nung cổ điển / Gạch mộc ấm áp
  ctx.beginPath();
  ctx.roundRect(mainLeft, floor1Y, mainW, floor1H, [4, 4, 0, 0]);
  const brickGrad = ctx.createLinearGradient(mainLeft, floor1Y, mainLeft, -fndH);
  brickGrad.addColorStop(0, effectiveDay ? "#b85d43" : "#441d13");
  brickGrad.addColorStop(0.5, effectiveDay ? "#a44e36" : "#36160d");
  brickGrad.addColorStop(1, effectiveDay ? "#8b3d27" : "#2a1008");
  ctx.fillStyle = brickGrad;
  ctx.fill();

  // Đường chỉ gạch đất nung tinh tế
  ctx.strokeStyle = effectiveDay ? "rgba(75, 25, 15, 0.35)" : "rgba(20, 5, 2, 0.45)";
  ctx.lineWidth = 1;
  for (let b = floor1Y + 10; b < -fndH; b += 10) {
    ctx.beginPath();
    ctx.moveTo(mainLeft, b);
    ctx.lineTo(cottageW, b);
    ctx.stroke();
  }

  // Dây thường xuân xanh leo bám bên tường góc phải
  ctx.fillStyle = effectiveDay ? "#2d6a4f" : "#122a20";
  const ivyNodes = [
    { x: cottageW - 4, y: -fndH - 12, r: 6 },
    { x: cottageW - 7, y: -fndH - 24, r: 7.5 },
    { x: cottageW - 5, y: -fndH - 38, r: 6.5 },
    { x: cottageW - 10, y: -fndH - 50, r: 5 },
  ];
  for (let iv = 0; iv < ivyNodes.length; iv++) {
    ctx.beginPath();
    ctx.arc(ivyNodes[iv].x, ivyNodes[iv].y, ivyNodes[iv].r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cửa sổ kính lớn 6 ô nghệ thuật (Grand Picture / Bay Window)
  const winX = mainLeft + 42;
  const winY = floor1Y + 8;
  const winW = 56;
  const winH = 40;

  // Quầng sáng ấm tỏa ra từ bên trong cửa sổ
  const winGlow = ctx.createRadialGradient(
    winX + winW / 2,
    winY + winH / 2,
    6,
    winX + winW / 2,
    winY + winH / 2,
    75,
  );
  winGlow.addColorStop(0, "rgba(255, 240, 140, 0.75)");
  winGlow.addColorStop(0.45, "rgba(255, 195, 65, 0.28)");
  winGlow.addColorStop(1, "rgba(255, 180, 50, 0)");
  ctx.fillStyle = winGlow;
  ctx.beginPath();
  ctx.arc(winX + winW / 2, winY + winH / 2, 75, 0, Math.PI * 2);
  ctx.fill();

  // Kính cửa sổ phát sáng vàng ấm
  ctx.fillStyle = effectiveDay ? "#fffadb" : "#ffd86b";
  ctx.beginPath();
  ctx.roundRect(winX, winY, winW, winH, [4, 4, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = effectiveDay ? "#4a2a14" : "#1a0e06";
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Nan gỗ chia 6 ô kính
  ctx.beginPath();
  ctx.moveTo(winX + winW / 3, winY);
  ctx.lineTo(winX + winW / 3, winY + winH);
  ctx.moveTo(winX + (winW * 2) / 3, winY);
  ctx.lineTo(winX + (winW * 2) / 3, winY + winH);
  ctx.moveTo(winX, winY + winH / 2);
  ctx.lineTo(winX + winW, winY + winH / 2);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Rèm ren uốn lượn phong cách Ghibli
  ctx.fillStyle = effectiveDay ? "rgba(230, 95, 80, 0.55)" : "rgba(180, 50, 40, 0.7)";
  ctx.beginPath();
  ctx.moveTo(winX + 2, winY + 2);
  ctx.quadraticCurveTo(winX + 10, winY + winH / 2, winX + 4, winY + winH - 2);
  ctx.lineTo(winX + 2, winY + winH - 2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(winX + winW - 2, winY + 2);
  ctx.quadraticCurveTo(winX + winW - 10, winY + winH / 2, winX + winW - 4, winY + winH - 2);
  ctx.lineTo(winX + winW - 2, winY + winH - 2);
  ctx.closePath();
  ctx.fill();

  // Máng hoa cửa sổ (Flower Window Box)
  const boxY = winY + winH;
  ctx.fillStyle = effectiveDay ? "#5c3317" : "#241307";
  ctx.fillRect(winX - 3, boxY, winW + 6, 9);
  ctx.strokeStyle = effectiveDay ? "#3d1f0a" : "#120803";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(winX - 3, boxY, winW + 6, 9);

  // Hoa cẩm tú cầu & hoa hồng nở rực rỡ trong máng
  const flColors = ["#e63946", "#ffb703", "#fb8500", "#ff006e", "#f72585", "#7209b7"];
  for (let fl = 0; fl < 10; fl++) {
    const fx = winX + 3 + fl * 5.4;
    const fy = boxY - 2 + Math.sin(fl * 1.6) * 3.2;

    ctx.fillStyle = "#38b000";
    ctx.beginPath();
    ctx.arc(fx - 1.5, fy + 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = flColors[fl % flColors.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // ----------------------------------------
  // 4. KHỐI GIAN CHÍNH: TẦNG 2 & ÁP MÁI (HALF-TIMBER UPPER FLOOR & ATTIC)
  // ----------------------------------------
  const floor2H = 50;
  const floor2Y = floor1Y - floor2H;

  // Tường vôi màu kem bơ ấm áp phong cách châu Âu
  ctx.beginPath();
  ctx.rect(mainLeft + 4, floor2Y, mainW - 8, floor2H);
  const stuccoGrad = ctx.createLinearGradient(0, floor2Y, 0, floor1Y);
  stuccoGrad.addColorStop(0, effectiveDay ? "#fff8ec" : "#554c3e");
  stuccoGrad.addColorStop(1, effectiveDay ? "#eddcc6" : "#41382b");
  ctx.fillStyle = stuccoGrad;
  ctx.fill();

  // Dầm gỗ sồi Tudor (Half-Timbering Beams)
  ctx.strokeStyle = effectiveDay ? "#4a2a14" : "#1a0e06";
  ctx.lineWidth = 3.2;
  // Dầm viền đáy tầng 2
  ctx.beginPath();
  ctx.moveTo(mainLeft, floor1Y);
  ctx.lineTo(cottageW, floor1Y);
  ctx.stroke();

  // Cột dầm gỗ đứng
  ctx.beginPath();
  ctx.moveTo(mainLeft + 36, floor2Y);
  ctx.lineTo(mainLeft + 36, floor1Y);
  ctx.moveTo(cottageW - 36, floor2Y);
  ctx.lineTo(cottageW - 36, floor1Y);
  ctx.stroke();

  // Thanh gỗ bắt chéo chữ X cổ điển hai bên
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(mainLeft + 6, floor2Y);
  ctx.lineTo(mainLeft + 36, floor1Y);
  ctx.moveTo(mainLeft + 36, floor2Y);
  ctx.lineTo(mainLeft + 6, floor1Y);
  ctx.moveTo(cottageW - 36, floor2Y);
  ctx.lineTo(cottageW - 6, floor1Y);
  ctx.moveTo(cottageW - 6, floor2Y);
  ctx.lineTo(cottageW - 36, floor1Y);
  ctx.stroke();

  // Cửa sổ áp mái tròn (Round Attic Window) ở giữa tầng 2
  const atticX = (mainLeft + cottageW) / 2;
  const atticY = floor2Y + 24;
  const atticR = 11;

  // Quầng sáng từ gác xép
  const atticGlow = ctx.createRadialGradient(atticX, atticY, 2, atticX, atticY, 32);
  atticGlow.addColorStop(0, "rgba(255, 235, 120, 0.7)");
  atticGlow.addColorStop(1, "rgba(255, 180, 50, 0)");
  ctx.fillStyle = atticGlow;
  ctx.beginPath();
  ctx.arc(atticX, atticY, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = effectiveDay ? "#fffadb" : "#ffd86b";
  ctx.beginPath();
  ctx.arc(atticX, atticY, atticR, 0, Math.PI * 2);
  ctx.fill();

  // Vành gỗ tròn & nan chữ thập
  ctx.strokeStyle = effectiveDay ? "#4a2a14" : "#1a0e06";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(atticX - atticR, atticY);
  ctx.lineTo(atticX + atticR, atticY);
  ctx.moveTo(atticX, atticY - atticR);
  ctx.lineTo(atticX, atticY + atticR);
  ctx.stroke();

  // Mái vòm che nhỏ phía trên cửa sổ tròn
  ctx.strokeStyle = effectiveDay ? "#8b3d27" : "#2a1008";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(atticX, atticY, atticR + 3, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();

  // ----------------------------------------
  // 5. ỐNG KHÓI ĐÁ MASONRY BỀ THẾ (GRAND STONE CHIMNEY)
  // ----------------------------------------
  const chimX = cottageW - 28;
  const chimY = floor2Y - 32;
  const chimW = 24;
  const chimH = 68;

  ctx.beginPath();
  ctx.rect(chimX, chimY, chimW, chimH);
  const chimGrad = ctx.createLinearGradient(chimX, 0, chimX + chimW, 0);
  chimGrad.addColorStop(0, effectiveDay ? "#754a3e" : "#2f1b16");
  chimGrad.addColorStop(0.5, effectiveDay ? "#916052" : "#3e241e");
  chimGrad.addColorStop(1, effectiveDay ? "#643c32" : "#24130f");
  ctx.fillStyle = chimGrad;
  ctx.fill();

  // Nắp chụp ống khói bằng đá
  ctx.fillStyle = effectiveDay ? "#4a2c24" : "#1a0d0a";
  ctx.fillRect(chimX - 3, chimY - 5, chimW + 6, 6);

  // Vân gạch đá trên ống khói
  ctx.strokeStyle = effectiveDay ? "rgba(45, 25, 20, 0.45)" : "rgba(10, 5, 4, 0.6)";
  ctx.lineWidth = 1;
  for (let cy = chimY + 8; cy < chimY + chimH; cy += 8) {
    ctx.beginPath();
    ctx.moveTo(chimX, cy);
    ctx.lineTo(chimX + chimW, cy);
    ctx.stroke();
  }

  // ----------------------------------------
  // 6. MÁI NGÓI DỐC CHỮ A UỐN CONG KIỂU GHIBLI (MAJESTIC SWEPT GABLE ROOF)
  // ----------------------------------------
  const roofPeakX = (mainLeft + cottageW) / 2 + 6;
  const roofPeakY = floor2Y - 26;
  const roofLeftX = mainLeft - 16;
  const roofRightX = cottageW + 16;
  const roofBaseY = floor2Y + 4;

  // Mái ngói dốc cong nhẹ uốn lượn (flared / swept curve)
  ctx.beginPath();
  ctx.moveTo(roofLeftX, roofBaseY);
  ctx.quadraticCurveTo(roofLeftX + 18, roofPeakY + 12, roofPeakX, roofPeakY);
  ctx.quadraticCurveTo(roofRightX - 18, roofPeakY + 12, roofRightX, roofBaseY);
  ctx.closePath();

  // Màu ngói xanh rêu đá Ghibli sâu thẳm / xanh ngọc bích cổ kính
  const roofGrad = ctx.createLinearGradient(0, roofPeakY, 0, roofBaseY);
  if (effectiveDay) {
    roofGrad.addColorStop(0, "#2a6f5e");
    roofGrad.addColorStop(0.4, "#215a4c");
    roofGrad.addColorStop(0.8, "#19453a");
    roofGrad.addColorStop(1, "#12332b");
  } else {
    roofGrad.addColorStop(0, "#163830");
    roofGrad.addColorStop(0.5, "#0f2621");
    roofGrad.addColorStop(1, "#091714");
  }
  ctx.fillStyle = roofGrad;
  ctx.fill();

  // Các hàng ngói vảy cá / ngói đất nung xếp lớp (Shingle Layer Curves)
  const roofRows = 5;
  for (let r = 1; r <= roofRows; r++) {
    const t = r / (roofRows + 1);
    const yRow = roofPeakY + (roofBaseY - roofPeakY) * t;
    const leftX = roofPeakX + (roofLeftX - roofPeakX) * t;
    const rightX = roofPeakX + (roofRightX - roofPeakX) * t;

    ctx.beginPath();
    ctx.moveTo(leftX, yRow);
    ctx.quadraticCurveTo(roofPeakX, yRow - 4, rightX, yRow);
    ctx.strokeStyle = effectiveDay ? "rgba(18, 51, 43, 0.6)" : "rgba(5, 15, 12, 0.7)";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(leftX, yRow - 1.5);
    ctx.quadraticCurveTo(roofPeakX, yRow - 5.5, rightX, yRow - 1.5);
    ctx.strokeStyle = effectiveDay ? "rgba(82, 183, 136, 0.4)" : "rgba(42, 111, 94, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Viền mép mái gỗ nổi dày
  ctx.beginPath();
  ctx.moveTo(roofLeftX - 2, roofBaseY + 2);
  ctx.quadraticCurveTo(roofLeftX + 18, roofPeakY + 12, roofPeakX, roofPeakY);
  ctx.quadraticCurveTo(roofRightX - 18, roofPeakY + 12, roofRightX + 2, roofBaseY + 2);
  ctx.strokeStyle = effectiveDay ? "#40916c" : "#1b4332";
  ctx.lineWidth = 3.6;
  ctx.stroke();

  // Chong chóng gió / Mũi tên gió (Weather Vane) trên đỉnh mái
  const vaneY = roofPeakY - 14;
  ctx.strokeStyle = effectiveDay ? "#ffd166" : "#806010";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(roofPeakX, roofPeakY);
  ctx.lineTo(roofPeakX, vaneY);
  ctx.stroke();

  // Mũi tên chỉ hướng gió
  const vaneAngle = 0.15;
  ctx.save();
  ctx.translate(roofPeakX, vaneY);
  ctx.rotate(vaneAngle);
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(7, 0);
  ctx.lineTo(4, -3);
  ctx.moveTo(7, 0);
  ctx.lineTo(4, 3);
  ctx.stroke();
  // Chú gà trống nhỏ trên chong chóng
  ctx.fillStyle = effectiveDay ? "#e63946" : "#66181e";
  ctx.beginPath();
  ctx.arc(0, -3.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ----------------------------------------
  // 7. GIAN HIÊN CHE MƯA & CỬA GỖ VÒM (COVERED TIMBER PORCH & ENTRANCE)
  // ----------------------------------------
  const porchRoofLeft = -6;
  const porchRoofRight = mainLeft + 8;
  const porchRoofY1 = floor1Y - 10;
  const porchRoofY2 = floor1Y + 16;

  // Mái hiên che mưa dốc vươn rộng che chở
  ctx.beginPath();
  ctx.moveTo(porchRoofRight, porchRoofY1);
  ctx.lineTo(porchRoofLeft, porchRoofY2);
  ctx.lineTo(porchRoofLeft + 4, porchRoofY2 + 5);
  ctx.lineTo(porchRoofRight, porchRoofY1 + 5);
  ctx.closePath();
  const porchRoofGrad = ctx.createLinearGradient(0, porchRoofY1, 0, porchRoofY2);
  porchRoofGrad.addColorStop(0, effectiveDay ? "#2a6f5e" : "#163830");
  porchRoofGrad.addColorStop(1, effectiveDay ? "#19453a" : "#0f2621");
  ctx.fillStyle = porchRoofGrad;
  ctx.fill();
  ctx.strokeStyle = effectiveDay ? "#40916c" : "#1b4332";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Cột trụ hiên gỗ sồi chạm khắc (2 cột đỡ mái hiên)
  const post1X = 6;
  const post2X = 48;
  const postY1 = porchRoofY2 + 3;
  const postY2 = -fndH;

  ctx.fillStyle = effectiveDay ? "#6b3c1b" : "#29160a";
  ctx.fillRect(post1X, postY1, 5.5, postY2 - postY1);
  ctx.fillRect(post2X, postY1, 5.5, postY2 - postY1);

  // Chân đế đá cột hiên
  ctx.fillStyle = effectiveDay ? "#8a7b6b" : "#322b24";
  ctx.fillRect(post1X - 2, postY2 - 4, 9.5, 4);
  ctx.fillRect(post2X - 2, postY2 - 4, 9.5, 4);

  // Lan can gỗ hiên nhà
  ctx.strokeStyle = effectiveDay ? "#542f15" : "#1c0f06";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(post1X + 5, -fndH - 14);
  ctx.lineTo(post2X, -fndH - 14);
  ctx.stroke();

  // Cửa chính vòm tròn bằng gỗ sồi cổ (Arched Oak Door)
  const doorX = 14;
  const doorY = -fndH - 52;
  const doorW = 32;
  const doorH = 52;

  ctx.beginPath();
  ctx.roundRect(doorX, doorY, doorW, doorH, [16, 16, 0, 0]);
  const doorGrad = ctx.createLinearGradient(doorX, 0, doorX + doorW, 0);
  doorGrad.addColorStop(0, effectiveDay ? "#5c3317" : "#241307");
  doorGrad.addColorStop(0.5, effectiveDay ? "#70401f" : "#2e1a0b");
  doorGrad.addColorStop(1, effectiveDay ? "#4e2a12" : "#1a0c04");
  ctx.fillStyle = doorGrad;
  ctx.fill();
  ctx.strokeStyle = effectiveDay ? "#381d09" : "#100602";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Ô kính tròn trên cửa chính phát sáng
  ctx.fillStyle = effectiveDay ? "#fffadb" : "#ffd86b";
  ctx.beginPath();
  ctx.arc(doorX + doorW / 2, doorY + 16, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = effectiveDay ? "#381d09" : "#100602";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Tay nắm cửa bằng đồng mạ vàng
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(doorX + doorW - 6, doorY + 32, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Đèn lồng sắt treo hiên nhà (Hanging Porch Lantern)
  const lantX = post2X + 2;
  const lantY = postY1 + 10;

  const lantGlow = ctx.createRadialGradient(lantX, lantY + 4, 1, lantX, lantY + 4, 38);
  lantGlow.addColorStop(0, "rgba(255, 220, 110, 0.85)");
  lantGlow.addColorStop(0.5, "rgba(255, 180, 50, 0.25)");
  lantGlow.addColorStop(1, "rgba(255, 150, 30, 0)");
  ctx.fillStyle = lantGlow;
  ctx.beginPath();
  ctx.arc(lantX, lantY + 4, 38, 0, Math.PI * 2);
  ctx.fill();

  // Xích treo đèn
  ctx.strokeStyle = effectiveDay ? "#2d1f14" : "#110b07";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(lantX, postY1);
  ctx.lineTo(lantX, lantY);
  ctx.stroke();

  // Thân đèn lồng
  ctx.fillStyle = effectiveDay ? "#ffed99" : "#ffcc4d";
  ctx.fillRect(lantX - 4, lantY, 8, 10);
  ctx.strokeRect(lantX - 4, lantY, 8, 10);

  // Bậc thềm tam cấp xếp đá trước hiên
  ctx.fillStyle = effectiveDay ? "#8a7b6b" : "#322b24";
  ctx.beginPath();
  ctx.roundRect(doorX - 6, -10, doorW + 16, 5, [2, 2, 0, 0]);
  ctx.roundRect(doorX - 3, -5, doorW + 22, 5, [2, 2, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = effectiveDay ? "rgba(50, 40, 30, 0.4)" : "rgba(10, 8, 6, 0.5)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * Cache nét nhà vào một canvas nhỏ, không cấp phát surface toàn màn hình cho từng lớp.
 *
 * @param effectiveDay - Palette cố định trong vòng đời renderer.
 * @param dpr - DPR đã giới hạn theo ngân sách pixel.
 * @param cottageW - Chiều rộng thiết kế của nhà.
 * @returns Hàm vẽ nhà từ cache, dự phòng vẽ trực tiếp nếu không có context phụ.
 */
export function createCottagePainter(effectiveDay: boolean, dpr: number, cottageW: number) {
  const cache = document.createElement("canvas");
  const width = 240,
    height = 260,
    originX = 24,
    originY = 230;
  cache.width = Math.ceil(width * dpr);
  cache.height = Math.ceil(height * dpr);
  const context = cache.getContext("2d");
  if (context) {
    context.scale(dpr, dpr);
    drawCottage(context, originX, originY, cottageW, effectiveDay);
  }
  /**
   * Đặt texture nhà tại mốc mới khi resize, không dựng lại từng nét.
   *
   * @param ctx - Ngữ cảnh canvas chính.
   * @param x - Mốc X của nhà.
   * @param y - Mốc Y của nhà.
   */
  return (ctx: CanvasRenderingContext2D, x: number, y: number): void => {
    if (context) ctx.drawImage(cache, x - originX, y - originY, width, height);
    else drawCottage(ctx, x, y, cottageW, effectiveDay);
  };
}
