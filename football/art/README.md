# الرسومات

- `approved-look.webp` الصورة التي اعتُمد منها الشكل، و`motion-test.html` أول تجربة حركة (في ساحة، قبل الملعب).
- `tools/pose.py` و`pose2.py` و`pano.py` و`crowd.py` و`ballguide.py` ترسم مخططات أولية، ثم `gen.py` يعيد رسمها بالألوان المائية حسب النصوص في `prompts.json` و`prompts-game.json`.
- `tools/swap.py` يركّب رأس البنت والولد الثاني على حركات الولد. `key.py` و`pack.py` يقصّان الرسومات ويحفظانها للعبة.

رُسمت محلياً بنموذج FLUX.2 [klein] 4B من Black Forest Labs (رخصة Apache 2.0، والنموذج نفسه غير مرفق).
