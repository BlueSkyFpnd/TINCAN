from PIL import Image, ImageDraw

S = 1024
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
# 背景：深紫黑，圆角方块
for y in range(S):
    t = y / S
    r = int(10 + 16 * t)
    g = int(8 + 10 * t)
    b = int(18 + 22 * t)
    d.line([(0, y), (S, y)], fill=(r, g, b, 255))
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=190, fill=255)
img.putalpha(mask)
d = ImageDraw.Draw(img)

# 地面警示条纹
for i in range(-S, S, 120):
    d.line([(i, 860), (i + 200, 660)], fill=(255, 170, 80, 26), width=26)

# 履带
for x0 in (190, 654):
    d.rounded_rectangle([x0, 430, x0 + 180, 780], radius=52, fill=(22, 20, 32, 255), outline=(255, 176, 96, 170), width=10)
    for y in range(470, 760, 56):
        d.rounded_rectangle([x0 + 36, y, x0 + 144, y + 24], radius=10, fill=(60, 54, 80, 255))

# 车体（橙色，略带高光）
d.rounded_rectangle([250, 470, 774, 745], radius=54, fill=(255, 170, 82, 255))
d.rounded_rectangle([276, 490, 748, 548], radius=26, fill=(255, 212, 150, 255))
d.rounded_rectangle([296, 640, 728, 710], radius=24, fill=(196, 110, 44, 255))
# 铆钉
for x in (320, 704):
    d.ellipse([x - 16, 588 - 16, x + 16, 588 + 16], fill=(120, 64, 24, 255))

# 炮塔底座
d.rounded_rectangle([380, 372, 644, 520], radius=40, fill=(255, 190, 110, 255))
d.rounded_rectangle([404, 392, 620, 436], radius=18, fill=(255, 228, 180, 255))
# 炮管（朝右上）
d.line([(560, 420), (830, 218)], fill=(34, 30, 46, 255), width=74)
d.line([(566, 414), (824, 222)], fill=(255, 216, 150, 255), width=40)
d.rounded_rectangle([760, 176, 890, 272], radius=30, fill=(58, 50, 78, 255))
# 核心（青色反应堆）
d.ellipse([464, 430, 560, 526], fill=(20, 50, 62, 255))
d.ellipse([486, 452, 538, 504], fill=(110, 235, 214, 255))
d.ellipse([500, 466, 524, 490], fill=(225, 255, 248, 255))

# 炮口火光
d.polygon([(900, 150), (964, 110), (924, 206), (992, 204), (912, 268), (884, 224), (850, 250), (876, 206)], fill=(255, 224, 150, 230))

# 输出两种尺寸
import os
os.makedirs('icons', exist_ok=True)
for size in (192, 512):
    out = img.resize((size, size), Image.LANCZOS)
    out.save(f'icons/icon-{size}.png')
print('icons generated')
