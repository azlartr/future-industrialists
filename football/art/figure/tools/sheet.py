# back and both sides of the clay figure on one sheet, at a known scale, for the painter to colour in
from PIL import Image
P=[(180,232,792),(90,352,672),(-90,352,672)]; W=sum(b-a for _,a,b in P)+16; o=Image.new('RGB',(1216,1024),'white'); x=(1216-W)//2+0; at={}
for y,a,b in P: o.paste(Image.open(f'clay_{y}.png').convert('RGB').crop((a,0,b,1024)),(x,0)); at[y]=(x-a); x+=b-a+8
o.save('sheet.png'); import json; json.dump(at,open('sheet.json','w')); print(W,at); o.resize((912,768)).save('/home/user/art/out/k2.png')
