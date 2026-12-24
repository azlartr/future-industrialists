# الرسومات

- `approved-look.webp` الصورة التي اعتُمد منها الشكل، و`motion-test.html` أول تجربة حركة (في ساحة، قبل الملعب).
- `tools/faces.py` و`faces2.py` يصممان الوجوه، خمسة في كل ورقة، و`cast.py` الأولاد المرسومين كاملين. ثم `gen.py` يعيد رسم المخططات بالألوان المائية حسب النصوص في `prompts.json` و`prompts-game.json`.
- `tools/heads.py` يقص الوجه، و`prep.py` و`bodies.py` الأجسام، و`leaps.py` جسم القفز والارتماء، و`kids.py` فيه بنية كل ولد وفريقه، و`make.py` يركب لكل ولد ورقة حركات، و`frames.py` يجمعها للعبة.
- `tools/venues.py` مخططات الملاعب، و`place.py` يصل الرسمة بأرض الملعب، و`wide.py` يطوّل المدرجات. `field.py` مخططات الملاعب الكبيرة بمقاساتها، و`register.py` يطابق الرسمة مع المخطط، و`stage.py` يركب الملعب مع المدرج. `mksnd.py` يقص الأصوات. `pano.py` و`stadium.py` و`skin.py` للمدرج والجمهور.

رُسمت محلياً بنموذج FLUX.2 [klein] 4B من Black Forest Labs (رخصة Apache 2.0، والنموذج نفسه غير مرفق).
