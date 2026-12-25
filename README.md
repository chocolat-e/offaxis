# OFF AXIS

**Chơi ngay: https://chocolat-e.github.io/offaxis/**

Hoặc tải về rồi mở `index.html` bằng Chrome hay Edge. Không cần cài gì, không cần mạng.

## Phím

| Phím | Lúc xoay góc nhìn | Lúc đang trượt | Lúc áp sát boss |
|---|---|---|---|
| `A` `D` (hoặc ◀ ▶) | xoay hoặc zoom, thả tay để nối | lật xuống mặt dưới đường, giữ thăng bằng trên ray | đánh bên trái, bên phải |
| `Space` | | nhảy, đá trả bóng | đánh phía trên |

Điện thoại: vuốt ngang thay cho `A` `D`, chạm thay cho `Space`.

## Thư mục

```
offaxis/
  index.html          trang game, mở file này để chơi
  style.css           màu, chữ, bố cục giao diện
  js/
    engine/           phần máy móc
      core.js         BẢNG CHỈNH SỐ: tốc độ, thời gian, độ khó, sát thương, FOV, số lần chớp
      print.js        cách vẽ kiểu in riso, bảng màu từng thế giới
      camera.js       mọi góc máy, đổi FOV, chớp hình, rung
      audio.js        nhạc và tiếng động
    world/            những thứ có trong game
      track.js        đường chạy, vật cản, đấu trường; danh sách KINDS: mỗi thế giới gồm những đoạn nào
      skater.js       nhân vật đầu mắt
      boss.js         5 con boss: hình dáng và KỊCH BẢN ĐÁNH (plan) của từng con
    game/             luật chơi
      game.js         nối đường, ngã, sang thế giới mới, tính điểm
      moves.js        A/D lúc trượt: lật mặt dưới, giữ thăng bằng, né vật cản
      fight.js        các đòn khi đánh boss: né, trả bóng, combo, cưỡi, đẩy nhau
      ui.js           chữ trên màn hình, phím bấm, các màn hình
  lib/                thư viện 3D và phông chữ, không cần sửa
  tests/              bot chơi thử, chạy trước mỗi lần deploy
  old/                các bản cũ, chỉ có trên máy, không đưa lên GitHub; xoá được
    1-tramflip/       bản tàu điện
    2-chop/           bản trượt ván chụp ảnh, làm dở
    3-offaxis-v1/     OFF AXIS trước khi thêm mechanic mới, mở index.html trong đó vẫn chơi được
```

## Muốn chỉnh

Dễ hơn hay khó hơn: sửa `js/engine/core.js`. Mỗi dãy số là năm thế giới, từ 1 tới 5.

- `align`: số giây để xoay cho khớp
- `tol`: lệch bao nhiêu độ vẫn được tính là khớp
- `lives`: số mạng
- `links`: số đoạn đường trước mỗi boss (tối đa 6)
- `runGap`: số giây giữa hai vật cản
- `comboBeats`: số nhịp được suy nghĩ cho mỗi đòn combo
- `push`: boss đẩy lại mạnh cỡ nào lúc đấu sức

Đổi cách boss đánh: sửa `plan` trong `js/world/boss.js`. Mỗi chữ là một nhịp nhạc, dấu chấm là nghỉ một nhịp, ví dụ `'ball . . wall . wave'`.

## Đưa bản mới lên mạng

```
git add -A
git commit -m "Nội dung thay đổi"
git push
```

Mỗi lần push lên `main`, GitHub cho bot chơi thử cả 5 thế giới rồi tự deploy. Nếu game hỏng thì trang cũ vẫn giữ nguyên, xem lý do ở tab Actions.

## Giấy phép của phần dùng lại

Three.js: MIT. Phông Outfit và Unbounded: SIL Open Font License, bản đầy đủ nằm trong `lib/fonts/`.
