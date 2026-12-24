from PIL import Image
import glob
f=sorted(glob.glob('st/*.jpg'));n=(len(f)+1)//2;o=Image.new('RGB',(n*370,2*650),'#888')
for i,x in enumerate(f):o.paste(Image.open(x).resize((360,640)),((i%n)*370,(i//n)*650))
o.save('sheet.png')
