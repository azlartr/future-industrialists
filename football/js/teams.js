/* The eight regional sides. Each super shot comes from the land the side plays for, and each one
   breaks a different rule of a normal shot (see superPath in sim.js). Players are fictional. */
export const TEAMS = [
  { id: 'riyadh', name: 'الرياض', kit: '#5b2a86', kit2: '#ffffff', shorts: '#ffffff', socks: '#5b2a86', gk: '#f2b705', glow: '#e9b872', ink: '#2a1245',
    power: { k: 'storm', name: 'عاصفة نجد', desc: 'الكرة تختفي داخل زوبعة رمل وتلفّ حول المدافعين' },
    cap: 'راكان', names: ['تركي', 'فهد', 'سعود', 'ماجد', 'زياد', 'راكان'], hair: 'swept', hairc: '#2b2233', eye: '#8a4fd0', st: [82, 86, 80, 78], sky: 'riyadh' },
  { id: 'qassim', name: 'القصيم', kit: '#b5321f', kit2: '#ffd98a', shorts: '#4a1a12', socks: '#b5321f', gk: '#2f9e8f', glow: '#ffb547', ink: '#3b120b',
    power: { k: 'dates', name: 'عِذق النخلة', desc: 'الكرة تتفرّق خمس كرات مثل التمر، وواحدة منها فقط حقيقية' },
    cap: 'نايف', names: ['صالح', 'علي', 'إبراهيم', 'عمر', 'أنس', 'نايف'], hair: 'spiky', hairc: '#7a3d17', eye: '#c9731a', st: [78, 80, 88, 80], sky: 'qassim' },
  { id: 'jeddah', name: 'جدة', kit: '#0c7fb0', kit2: '#ffffff', shorts: '#0b3e66', socks: '#ffffff', gk: '#f26b3a', glow: '#7fe3f5', ink: '#062b45',
    power: { k: 'wave', name: 'موجة البحر', desc: 'الكرة تركب موجة تعلو وتهبط فوق رؤوس المدافعين' },
    cap: 'هتّان', names: ['سامي', 'رائد', 'حسن', 'مازن', 'وسام', 'هتّان'], hair: 'curly', hairc: '#1c1a24', eye: '#1c9fc4', st: [84, 82, 84, 74], sky: 'jeddah' },
  { id: 'eastern', name: 'الشرقية', kit: '#e8590c', kit2: '#1d1d26', shorts: '#1d1d26', socks: '#e8590c', gk: '#7bc043', glow: '#ffcf3f', ink: '#3a1500',
    power: { k: 'flare', name: 'شعلة الحقل', desc: 'أسرع تسديدة: خط مستقيم من لهب يدفع كل من يقف أمامه' },
    cap: 'بدر', names: ['خليفة', 'جاسم', 'يوسف', 'سلمان', 'أحمد', 'بدر'], hair: 'flame', hairc: '#c8341a', eye: '#e08a00', st: [80, 90, 76, 80], sky: 'eastern' },
  { id: 'asir', name: 'عسير', kit: '#1f8a5b', kit2: '#fff3c4', shorts: '#fff3c4', socks: '#1f8a5b', gk: '#8e44ad', glow: '#d6f5e6', ink: '#0a3020',
    power: { k: 'fog', name: 'ضباب السودة', desc: 'الكرة تغيب في الضباب ولا تظهر إلا أمام الحارس' },
    cap: 'غيث', names: ['محمد', 'عايض', 'مفرح', 'سعيد', 'عبدالله', 'غيث'], hair: 'long', hairc: '#33404d', eye: '#2aa876', st: [80, 78, 84, 86], sky: 'asir' },
  { id: 'tabuk', name: 'تبوك', kit: '#dfeaf5', kit2: '#2a62c9', shorts: '#2a62c9', socks: '#dfeaf5', gk: '#e23b52', glow: '#bfe9ff', ink: '#12306b',
    power: { k: 'snow', name: 'ثلج اللوز', desc: 'برد جبل اللوز يجمّد أقدام المدافعين والحارس لحظة' },
    cap: 'سطّام', names: ['عقيل', 'ضاري', 'حامد', 'عواد', 'فارس', 'سطّام'], hair: 'icy', hairc: '#c9d7e8', eye: '#3f8cff', st: [86, 80, 78, 78], sky: 'tabuk' },
  { id: 'hail', name: 'حائل', kit: '#7d4a2e', kit2: '#f0d9b5', shorts: '#f0d9b5', socks: '#7d4a2e', gk: '#3d6fd1', glow: '#ff8e5e', ink: '#2e170b',
    power: { k: 'rock', name: 'صخرة أجا', desc: 'أثقل تسديدة: ترتد عن الأرض وتطيح بمن يحاول صدّها' },
    cap: 'مشعل', names: ['عبدالعزيز', 'سعد', 'حمود', 'نواف', 'ثامر', 'مشعل'], hair: 'buzz', hairc: '#3a2418', eye: '#a8531d', st: [74, 86, 78, 90], sky: 'hail' },
  { id: 'jazan', name: 'جازان', kit: '#f2c200', kit2: '#1f5c3a', shorts: '#1f5c3a', socks: '#f2c200', gk: '#ff5fa2', glow: '#fff27a', ink: '#3b3000',
    power: { k: 'bolt', name: 'رعد فيفاء', desc: 'الكرة تغيّر اتجاهها مع كل برق، ولا أحد يعرف زاويتها الأخيرة' },
    cap: 'يحيى', names: ['موسى', 'هادي', 'جابر', 'حسين', 'علي', 'يحيى'], hair: 'tail', hairc: '#201a14', eye: '#d6a800', st: [90, 80, 82, 72], sky: 'jazan' }
];
export const byId = id => TEAMS.find(t => t.id === id);
export const NUMS = [1, 4, 5, 8, 11, 10];
export const LEVELS = [
  { id: 0, name: 'حارة', d: 'للّعب الخفيف' },
  { id: 1, name: 'دوري', d: 'منافسة متوازنة' },
  { id: 2, name: 'محترف', d: 'يضغط ويمرر بسرعة' },
  { id: 3, name: 'أسطورة', d: 'لا يرحم' }
];
