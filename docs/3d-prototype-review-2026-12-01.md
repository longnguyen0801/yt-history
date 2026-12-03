# Review bản dựng thử 3D Điện Biên Phủ (1/12/2026)

Bản được xem: `dbp-demo-high-final.mp4` (99,9 s, render 21:49, nhánh `claude/battle-3d-prototype-0c7913`), chưa có
lớp nổ Blender. Hai agent độc lập: (1) review 40 khung hình (2,5 s/khung); (2) so với 7 video đối thủ qua storyboard.
Mốc thời gian đối thủ ước lượng ±10 s.

## Đối thủ đã xem
| Kênh | Video | View | Dài | Phong cách |
|---|---|---|---|---|
| The Operations Room | [Ia Drang 65 (1/2)](https://www.youtube.com/watch?v=6i4zLTiwTWA) | 4,17 triệu | 18:05 | Bản đồ vệ tinh, ký hiệu NATO |
| Real Time History | [Why France Lost… Dien Bien Phu](https://www.youtube.com/watch?v=dZUmgavuC68) | 2,07 triệu | 22:49 | Phim tư liệu, ảnh có tên, bản đồ địa hình |
| The Armchair Historian | [The Battle of Dien Bien Phu](https://www.youtube.com/watch?v=vAVYfh2_GTE) | 1,06 triệu | 15:05 | Tranh 2D, bản đồ lòng chảo |
| Yarnhub | [6 Hours in Hell – Roy Benavidez](https://www.youtube.com/watch?v=rPHtqMd6tw4) | 0,84 triệu | 6:02 | 3D điện ảnh, cận mặt |
| Kings and Generals | [How Vietnam Defended Against the Mongols](https://www.youtube.com/watch?v=HK_2PeTydcA) | 0,73 triệu | 20:03 | Bản đồ vùng, nhân vật 3D bán thân, icon |
| Historigraph | [Battle of Điện Biên Phủ](https://www.youtube.com/watch?v=_URAD-6aD1U) | 0,27 triệu | 15:30 | Bản đồ 2D, biểu tượng đơn vị, thẻ chỉ huy |
| Simple History | [POV: You Wake Up In The Tet Offensive](https://www.youtube.com/watch?v=L72o6Y-kPrw) | 0,15 triệu | 9:56 | 2D, góc nhìn người lính |

## Mình đang hơn hoặc ngang
- Bản đồ bay thẳng xuống địa hình 3D thật (DEM): không đối thủ nào trong 7 video làm.
- Ghi chú trung thực ("3D reconstruction · not to scale", "Schematic map"); kể phía dân công Việt Nam.
- Bản đồ vây hãm (13/3 → 7/5) dễ đọc; đúng bảng màu, font, quy tắc một thứ đỏ.
- Không vi phạm quy tắc kênh (không thương vong, cờ, người thật dựng 3D).

## Việc cần làm, xếp ưu tiên
**Cao**
1. Mở đầu bằng một khoảnh khắc: pháo khai hỏa 13/3 (chớp đầu nòng, rung máy, khói) trong 3–5 s đầu; bản đồ vào sau.
2. Cảnh xung phong (~57–62 s): lính nhìn từ sau như mất đầu; khung hòa cảnh làm lính trong suốt. Đặt máy thấp, chếch
   ngang; chuyển cảnh bằng cắt hoặc quét khói.
3. Lòng chảo 3D (~50–55 s): đáy phẳng màu kem có vân sọc. Thêm ruộng, sông Nậm Rốm, đường băng, ghim cứ điểm khớp bản đồ.
4. Sân bay (~72–77 s): mép đất cắt thẳng ở chân trời, thiếu núi; C-47 quá nhỏ. Dùng núi DEM làm nền, sương chân núi.
5. Chiến hào (~80 s): sương quá dày, đường nối trên trời; hào chỉ là bao cát trên đất phẳng. Đào rãnh thật, giảm sương gần.
6. Bản đồ: ký hiệu đơn vị (kiểu NATO đơn giản, màu kênh) và mũi tên tự vẽ dần; đỏ chỉ cho mũi tên/cứ điểm đang kể.
   Bản đồ phải tràn hết khung 16:9 (đang có hai dải tối hai bên).

**Vừa**
7. `CommanderCard`: ảnh tư liệu thật + tên + chức vụ + câu trích có nguồn (Giáp, Navarre, de Castries; ảnh có giấy phép).
8. Cận cảnh không mặt: tay đẩy xe thồ, tay kéo dây, mũ dưới mưa, nòng pháo giật; camera ngang tầm mắt; mỗi cảnh 5–6 s.
9. Kéo pháo: dải đen ngang mắt (bóng vành mũ); pháo bánh nan sai, phải là lựu pháo 105 ly bánh lốp; lính giống hệt nhau.
10. Chuyển cảnh zoom bản đồ → 3D: lộ ô chữ nhật sắc giữa nền mờ; dùng mặt nạ tròn mềm.
11. Ném bom: cây xếp đều như vườn ươm, mảng chữ nhật nâu sau nổ, máy bay quá nhỏ.
12. Biểu đồ so sánh lực lượng (lưới chấm/cột màu kênh); số thương vong phải đạt mức C (2 nguồn).

**Thấp**
13. Ánh sáng: gần như mọi cảnh trời xám đục. Một hai cảnh nắng xiên có tia sáng; biến thể đêm, mưa cho tháng 3–5.
14. Nhịp: ba quãng 10–12 s gần đứng hình (dân công, hầm pháo, thẻ kết).
15. Thẻ ảnh trên bản đồ chỉ có tàu sân bay Mỹ: thêm ảnh tư liệu phía Việt Nam cho cân bằng.
16. Icon kiểu bản in để giải thích mưa, hậu cần, tầm pháo, cầu hàng không.
