'use strict';

// Hinglish = Hindi words written in the Roman (English) alphabet, plus the
// everyday Hindi-English mix spoken across India.
// Format: "display word|alternate spelling|another accepted answer".
// The first spelling is shown to the drawer and used for the hint; any of the
// spellings counts as a correct guess (common spelling variants such as
// "paani"/"pani" are also matched automatically by lib/guess.js).
module.exports = [
  // Khaana-peena (food & drinks)
  'chai|chay', 'samosa', 'jalebi', 'laddoo|ladoo|laddu|ladu', 'rasgulla|rosogolla', 'gulab jamun',
  'golgappa|pani puri|puchka', 'pav bhaji', 'vada pav|wada pav', 'dosa|dosai', 'idli', 'biryani',
  'paratha|parantha', 'roti|chapati', 'dal|daal', 'chawal', 'kheer', 'halwa', 'lassi', 'nimbu pani|shikanji',
  'kulfi', 'barfi|burfi', 'pakoda|pakora|bhajiya', 'poha', 'upma', 'khichdi', 'paneer', 'rajma',
  'chole bhature', 'aloo tikki', 'momos|momo', 'maggi', 'papad', 'achaar|achar', 'raita', 'dahi',
  'makkhan|makhan', 'ghee', 'doodh|dudh', 'shakkar|cheeni|chini', 'namak', 'mithai', 'peda|pedha',
  'kachori', 'dhokla', 'thepla', 'naan', 'tandoori chicken', 'kebab|kabab', 'chaat', 'bhel puri',
  'sev', 'gajar ka halwa', 'gola|baraf ka gola', 'paan', 'thandai', 'chhaas|chaas',
  // Sabzi aur phal (vegetables & fruits)
  'aloo|alu', 'pyaaz|pyaj|kanda', 'tamatar', 'gajar', 'mooli|muli', 'bhindi', 'baingan|baigan',
  'gobhi|gobi', 'matar', 'mirchi', 'adrak', 'lehsun|lahsun', 'kaddu', 'kheera|khira', 'karela',
  'nimbu|neembu', 'dhaniya', 'pudina', 'kela', 'aam', 'seb|saeb', 'angoor|angur', 'tarbooz|tarbuj',
  'kharbooja|kharbuja', 'nariyal', 'anaar|anar', 'santra|santara', 'papita', 'amrood|amrud', 'cheeku|chiku',
  'jamun', 'imli', 'ganna', 'bhutta|makka', 'khajoor|khajur', 'badaam|badam', 'kaju',
  // Ghar ka saamaan (household things)
  'chappal', 'joota|juta', 'kursi', 'mez|mej', 'palang|khatiya|charpai', 'takiya', 'chadar|chaddar',
  'razai|rajai', 'pankha', 'darwaza|darvaja', 'khidki', 'chaabi|chabi', 'taala|tala', 'ghadi', 'chashma',
  'chhata|chhatri', 'thaila|jhola', 'balti', 'lota', 'matka|ghada', 'thali', 'katori', 'chammach|chamach',
  'belan', 'tawa', 'kadhai|kadai', 'chulha', 'pressure cooker', 'almari|almirah', 'sheesha|aaina',
  'kanghi', 'sabun', 'tauliya|towel', 'jhadu', 'pochha', 'diya|deeya', 'mombatti', 'deewar|diwar',
  'chhat', 'seedhi|sidhi', 'jhoola|jhula', 'chatai', 'gamla', 'dabba|tiffin', 'bartan', 'cooler',
  'inverter', 'mixie|mixer', 'sil batta', 'hukka|hookah', 'chimta', 'ghanti',
  // Kudrat (nature & weather)
  'suraj|sooraj', 'chaand|chand', 'taara|tara', 'baadal|badal', 'baarish|barish', 'bijli', 'pahaad|pahad',
  'nadi', 'samundar|samudra', 'ped', 'phool|fool', 'patta', 'ghaas|ghas', 'aasmaan|asman',
  'indradhanush|satrangi', 'hawa', 'aag', 'paani|pani', 'barf|baraf', 'toofan|tufan', 'jungle|jangal',
  'registan|rait', 'jheel|jhil', 'jharna', 'patthar|pathar', 'mitti', 'kuaan|kuan|kuwan', 'peepal',
  'bargad', 'kamal', 'gulab', 'genda',
  // Jaanwar (animals)
  'kutta|kutte', 'billi', 'gaay|gai|gay', 'bhains', 'bakri', 'ghoda|ghora', 'haathi|hathi', 'sher',
  'cheetah|chita', 'bandar', 'bhaalu|bhalu', 'oont|unt', 'gadha', 'chooha|chuha', 'saanp|sanp',
  'machhli|machli', 'murgi|murga', 'mor', 'tota|totaa', 'kauwa|kauva', 'chidiya', 'kabootar|kabutar',
  'ullu|ulloo', 'titli', 'machhar|machchar', 'makdi|makri', 'chhipkali|chipkali', 'kachhua|kachua',
  'magarmachh|magarmach', 'khargosh', 'hiran', 'lomdi', 'bhediya', 'mendhak|medak', 'keeda|kida',
  'cheenti|chinti', 'madhumakkhi|madhumakhi', 'bail', 'suar', 'gilhari', 'chamgadar', 'jhinga|jhingha',
  'giddh', 'baaz|baj', 'hans', 'battakh|batakh',
  // Shareer (body)
  'aankh|ankh', 'naak|nak', 'kaan|kan', 'munh|muh', 'daant|dant', 'haath|hath', 'pair|pao', 'ungli',
  'baal|bal', 'sar|sir', 'pet', 'dil', 'dimaag|dimag', 'moonchh|moochh|munch', 'daadhi|dadhi', 'gardan',
  'kandha', 'ghutna', 'kamar', 'hothh|honth|hoth', 'jeebh|jibh', 'naakhoon|nakhun',
  // Log (people)
  'doodhwala|dudhwala', 'dhobi', 'chaiwala|chaiwalla', 'sabziwala|sabjiwala', 'pandit|pujari', 'hawaldar',
  'daakiya|dakiya', 'raja', 'rani', 'chor', 'sipahi', 'masterji|master ji', 'dulha', 'dulhan', 'baraat|barat',
  'naani|nani', 'daadi|dadi', 'chacha', 'mama', 'bachcha|bacha', 'budhha|buddha', 'kisaan|kisan', 'darzi|darji',
  'naai|nai', 'mochi', 'madaari|madari', 'sapera', 'jadugar', 'pehelwan|pahalwan', 'sharmaji ka beta',
  'bhoot|bhut', 'pari', 'chudail', 'rakshas|rakshash',
  // Kapde aur gehne (clothes & jewellery)
  'kurta', 'saree|sari', 'dupatta|chunni', 'lehenga|lehnga', 'dhoti', 'pagdi|pagri|safa', 'topi',
  'jhumka|jhumke', 'choodi|chudi|bangle', 'paayal|payal', 'mangalsutra', 'bindi', 'sindoor|sindur',
  'nath', 'kangan', 'salwar', 'lungi', 'gamchha|gamcha', 'sherwani', 'shawl|shaal', 'sweater|swetar',
  'mojri|jutti',
  // Tyohaar aur sanskriti (festivals & culture)
  'diwali|deepawali', 'holi', 'rangoli', 'patakha|patakhe', 'rakhi', 'mehendi|mehndi', 'tilak',
  'mandir', 'masjid', 'gurudwara', 'girja|church', 'aarti|arti', 'pooja|puja', 'shaadi|shadi',
  'band baaja|band baja', 'dhol', 'tabla', 'sitar', 'bansuri', 'harmonium', 'shehnai', 'dandiya',
  'garba', 'bhangra', 'kathputli', 'mela', 'raavan|ravan', 'kalash', 'janmashtami|dahi handi',
  'pichkari', 'gulaal|gulal', 'lohri', 'eid', 'chand raat', 'patang baazi|kite festival',
  // Khel (games)
  'patang', 'manjha|manja', 'kabaddi', 'kho kho', 'gilli danda', 'kanche', 'lattu|lattoo', 'pitthu|pittu',
  'chhupan chhupai|lukka chuppi', 'antakshari', 'ludo', 'carrom', 'saanp seedhi|sanp sidhi', 'gully cricket',
  'kushti', 'shatranj|chess', 'pakdam pakdai', 'raja mantri chor sipahi', 'langdi', 'chidiya udd',
  // Safar (transport & places)
  'rickshaw|riksha', 'auto|auto rickshaw', 'tanga|tonga', 'bailgaadi|bailgadi', 'cycle|saikil', 'scooty',
  'rail gaadi|railgadi|train', 'hawai jahaaz|hawai jahaj|aeroplane', 'naav|nav|kashti', 'truck|trak',
  'gaon|gaanv|gav', 'shehar|shahar', 'bazaar|bajar', 'dukaan|dukan', 'ghar', 'school|vidyalaya',
  'aspataal|aspatal|hospital', 'station|steshan', 'khet', 'dhaba', 'chauraha', 'pul', 'sadak', 'galli|gali',
  'kila|qila', 'mahal', 'taj mahal', 'india gate', 'kutub minar|qutub minar', 'chandni chowk',
  // Desi vibes & phrases
  'jugaad|jugad', 'timepass|time pass', 'bindaas|bindas', 'jhakaas|jhakas', 'dhamaal|dhamal',
  'nautanki', 'filmy', 'desi', 'chalta hai', 'arre yaar|are yar', 'power cut|bijli gayi', 'traffic jam',
  'chai break', 'selfie', 'kumbhkaran', 'lungi dance', 'naagin dance|nagin dance', 'thumka',
  'sasta|sasta maal', 'mehngai|mehangai', 'bhaukaal|bhokal', 'jalwa', 'dhinchak', 'pataka',
  'ghoda gaadi', 'ullu banana', 'nazar lagna|nazar', 'nimbu mirchi', 'kaala teeka|kala tika', 'dahi cheeni',
  'gol gol', 'dil se', 'mann ki baat', 'gappe', 'chakkar', 'pagal|paagal', 'bakwaas|bakwas',
  'thappad|thapad', 'kaan khinchna', 'murga banna', 'chhota bheem|chota bheem', 'shaktimaan|shaktiman',
  'cricket bat', 'chashmish', 'dabbawala|dabbawalla', 'tension mat le', 'paisa vasool|paisa wasool',
];
