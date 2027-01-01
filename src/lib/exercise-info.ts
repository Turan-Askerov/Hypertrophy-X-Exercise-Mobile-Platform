/**
 * Pure TypeScript exercise metadata & Turkish label helpers.
 * Intentionally contains zero React Native / Expo imports so `node` tests can run directly.
 */

export type ExerciseMediaId =
  | 'bench-press'
  | 'dumbbell-bench-press'
  | 'incline-bench-press'
  | 'incline-dumbbell-press'
  | 'decline-bench-press'
  | 'chest-press-machine'
  | 'push-ups-bw'
  | 'push-ups-weighted'
  | 'cable-cross-over'
  | 'dumbbell-flyes'
  | 'pec-deck-fly'
  | 'arnold-press'
  | 'dumbbell-shoulder-press'
  | 'overhead-press'
  | 'shoulder-press'
  | 'shoulder-press-machine'
  | 'behind-the-neck-press'
  | 'face-pulls'
  | 'upright-row'
  | 'dumbbell-front-raises'
  | 'cable-lateral-raises'
  | 'lateral-raises'
  | 'cable-rear-delt-fly'
  | 'rear-delt-fly'
  | 'dumbbell-rear-delt-fly'
  | 'bicep-curl'
  | 'cable-bicep-curl'
  | 'concentration-curl'
  | 'incline-dumbbell-curl'
  | 'seated-dumbbell-biceps-curl'
  | 'wide-grip-barbell-biceps-curl'
  | 'hammer-curl'
  | 'preacher-curl'
  | 'preacher-curl-dumbbell'
  | 'preacher-curl-z-bar'
  | 'preacher-curl-machine'
  | 'barbell-row'
  | 'pull-ups-bw'
  | 'weighted-pull-up'
  | 'chin-ups-bw'
  | 'chin-ups-weighted'
  | 'scapular-pull-ups-bw'
  | 'scapular-pull-ups-weighted'
  | 'dumbbell-row'
  | 'barbell-shrugs'
  | 'dumbbell-shrugs'
  | 'chest-supported-dumbbell-scapular-retraction'
  | 'inverted-row-bw'
  | 'hyperextension-bw'
  | 'hyperextension-weighted'
  | 'bent-over-row'
  | 'scapular-push-ups-bw'
  | 'scapular-push-ups-weighted'
  | 'deadlift'
  | 'squat'
  | 'bodyweight-squat'
  | 'front-squat'
  | 'dip-squat-weighted'
  | 'goblet-squat'
  | 'bulgarian-split-squat-bw'
  | 'bulgarian-split-squad'
  | 'romanian-deadlift'
  | 'glute-bridge-bw'
  | 'glute-bridge'
  | 'step-up'
  | 'calf-raises-bw'
  | 'calf-raises'
  | 'standing-calf-raise-barbell'
  | 'seated-calf-raise'
  | 'smith-machine-calf-raise'
  | 'cable-hip-adduction'
  | 'machine-adductor'
  | 'dips-bw'
  | 'dips-weighted'
  | 'skull-crushers'
  | 'cable-rope-overhead-tricep-extension'
  | 'tricep-push-down'
  | 'close-grip-bench-press'
  | 'dumbbell-kickbacks'
  | 'overhead-tricep-extension'
  | 'kettlebell-swings'
  | 'cable-crunches'
  | 'seated-crunch'
  | 'russian-twist'
  | 'weighted-russian-twist';

const MUSCLE_TR_MAP: Record<string, string> = {
  chest: 'Göğüs (Pectoralis Major)',
  upper_chest: 'Üst Göğüs',
  front_delts: 'Ön Omuz',
  side_delts: 'Yan Omuz',
  rear_delts: 'Arka Omuz',
  triceps: 'Arka Kol (Triceps)',
  biceps: 'Ön Kol (Biceps)',
  forearms: 'Ön Kol Bilek (Forearms)',
  lats: 'Kanat (Latissimus Dorsi)',
  upper_back: 'Üst Sırt',
  upper_traps: 'Üst Trapez',
  mid_traps: 'Orta Trapez',
  middle_traps: 'Orta Trapez',
  med_trap: 'Orta Trapez',
  lower_traps: 'Alt Trapez',
  traps: 'Trapez',
  rhomboids: 'Romboid',
  romboids: 'Romboid',
  spinal_erectors: 'Alt Sırt (Erektörler)',
  lower_back: 'Alt Sırt',
  serratus_anterior: 'Serratus Anterior',
  infraspinatus: 'İnfraspinatus',
  subscapularis: 'Subskapularis',
  teres_minor: 'Teres Minor',
  rotator_cuff: 'Rotator Manşet',
  levator_scapulae: 'Levator Skapula',
  quads: 'Ön Bacak (Quadriceps)',
  hamstrings: 'Arka Bacak (Hamstring)',
  glutes: 'Kalça (Gluteus)',
  gluteus_maximus: 'Gluteus Maximus',
  gluteus_medius: 'Gluteus Medius',
  calves: 'Baldır (Calf)',
  adductors: 'İç Bacak (Adductors)',
  hip_external_rotators: 'Kalça Dış Rotatörleri',
  hip_internal_rotators: 'Kalça İç Rotatörleri',
  abs: 'Karın (Abs)',
  obliques: 'Yan Karın (Oblikler)',
};

const MUSCLE_SHORT_TR_MAP: Record<string, string> = {
  chest: 'Göğüs',
  upper_chest: 'Üst Göğüs',
  front_delts: 'Ön Omuz',
  side_delts: 'Yan Omuz',
  rear_delts: 'Arka Omuz',
  triceps: 'Triceps',
  biceps: 'Biceps',
  forearms: 'Ön Kol',
  lats: 'Sırt / Kanat',
  upper_back: 'Üst Sırt',
  upper_traps: 'Üst Trapez',
  mid_traps: 'Orta Trapez',
  middle_traps: 'Orta Trapez',
  med_trap: 'Orta Trapez',
  lower_traps: 'Alt Trapez',
  traps: 'Trapez',
  rhomboids: 'Romboid',
  romboids: 'Romboid',
  spinal_erectors: 'Alt Sırt',
  lower_back: 'Alt Sırt',
  serratus_anterior: 'Serratus',
  infraspinatus: 'Rotator Manşet',
  subscapularis: 'Rotator Manşet',
  teres_minor: 'Rotator Manşet',
  rotator_cuff: 'Rotator Manşet',
  levator_scapulae: 'Levator Skapula',
  quads: 'Ön Bacak',
  hamstrings: 'Arka Bacak',
  glutes: 'Kalça',
  gluteus_maximus: 'Kalça',
  gluteus_medius: 'Kalça',
  calves: 'Baldır',
  adductors: 'İç Bacak',
  hip_external_rotators: 'Kalça Rotatörleri',
  hip_internal_rotators: 'Kalça Rotatörleri',
  abs: 'Karın',
  obliques: 'Yan Karın',
};

const MOVEMENT_PATTERN_TR_MAP: Record<string, string> = {
  horizontal_press: 'Yatay İtiş',
  incline_press: 'Eğimli İtiş',
  decline_press: 'Ters Eğimli İtiş',
  chest_adduction: 'Göğüs Kapama',
  horizontal_adduction: 'Yatay Kapama',
  fly: 'Açış (Fly)',
  vertical_press: 'Dikey İtiş',
  horizontal_pull: 'Yatay Çekiş',
  vertical_pull: 'Dikey Çekiş',
  vertical_pull_upright: 'Dikey Çekiş (Upright)',
  external_rotation_pull: 'Dış Rotasyon Çekişi',
  horizontal_abduction: 'Yatay Açış (Arka Omuz)',
  squat: 'Squat / Çömelme',
  hinge: 'Kalça Menteşesi',
  elbow_flexion: 'Dirsek Bükme',
  elbow_flexion_neutral: 'Nötr Dirsek Bükme (Hammer)',
  elbow_flexion_pronated: 'Ters Tutuş Dirsek Bükme',
  elbow_extension: 'Dirsek Açma',
  overhead_elbow_extension: 'Baş Üstü Dirsek Açma',
  knee_extension: 'Diz Açma',
  knee_flexion: 'Diz Bükme',
  hip_abduction: 'Kalça Açma',
  hip_adduction: 'Kalça Kapama',
  hip_extension: 'Kalça Uzatma',
  shoulder_abduction: 'Omuz Açma',
  shoulder_flexion: 'Omuz Kaldırma',
  shoulder_extension: 'Omuz Geri Çekme',
  external_rotation: 'Dış Rotasyon',
  internal_rotation: 'İç Rotasyon',
  core_flexion: 'Gövde Bükme',
  core_stability: 'Gövde Stabilizasyonu',
  hip_hinge_power: 'Patlayıcı Kalça Menteşesi',
  trunk_flexion: 'Gövde Bükme',
  trunk_rotation: 'Gövde Rotasyonu',
  plantar_flexion: 'Ayak Bileği İtişi',
};

const EQUIPMENT_TR_MAP: Record<string, string> = {
  barbell: 'Halter (Bar)',
  flat_bench: 'Düz Sehpa',
  adjustable_bench: 'Ayarlanabilir Sehpa',
  incline_bench: 'Eğimli Sehpa',
  decline_bench: 'Ters Eğimli Sehpa',
  bench: 'Sehpa',
  bench_optional: 'Sehpa (İsteğe Bağlı)',
  free_weight_or_machine: 'Serbest Ağırlık / Makine',
  dumbbell: 'Dambıl',
  dumbbells: 'Dambıl',
  cable: 'Kablo',
  cable_machine: 'Kablo İstasyonu',
  rope: 'Halat (Rope)',
  bar: 'Halter / Bar',
  machine: 'Makine',
  ez_bar: 'Z-Bar',
  barbell_or_ez_bar: 'Halter / Z-Bar',
  dumbbell_or_ez_bar: 'Dambıl / Z-Bar',
  ez_bar_or_dumbbell: 'Z-Bar / Dambıl',
  preacher_bench: 'Preacher Sehpası (Scott)',
  preacher_curl_machine: 'Preacher Curl Makinesi',
  pull_up_bar: 'Barfiks Demiri',
  dip_bars: 'Paralel Bar',
  dip_belt: 'Ağırlık Kemeri (Dip Belt)',
  dip_station: 'Dips İstasyonu',
  kettlebell: 'Kettlebell',
  smith_machine: 'Smith Machine',
  row_machine: 'Row Machine',
  chest_press_machine: 'Chest Press Makinesi',
  shoulder_press_machine: 'Omuz Press Makinesi',
  pec_deck_machine: 'Pec Deck Makinesi',
  leg_press_machine: 'Leg Press Makinesi',
  hack_squat_machine: 'Hack Squat Makinesi',
  rack: 'Rack',
  squat_rack: 'Squat Rack',
  band: 'Direnç Bandı',
  bodyweight: 'Vücut Ağırlığı',
  floor: 'Zemin',
  plate: 'Ağırlık Plakası',
  weight_belt: 'Ağırlık Kemeri',
  weight_plate_or_vest: 'Plaka / Ağırlık Yeleği',
  ab_crunch_machine: 'Karın Crunch Makinesi',
  dumbbell_or_plate: 'Dambıl / Ağırlık Plakası',
};

const FORM_TIPS_TR_MAP: Partial<Record<string, string[]>> = {
  'bench-press': [
    'Kürek kemiklerini geriye ve aşağıya sabitle, ayaklarını yere sağlam bas.',
    'Barı kontrollü şekilde orta göğüs hizasına indir; dirsekleri gövdeyle ~45° açıda tut.',
    'Bileklerini dik koruyarak barı göğüsten yukarı doğru dengeli ve kontrollü it.',
  ],
  'dumbbell-bench-press': [
    'Kürek kemiklerini sehpaya sabitle ve dambılları göğüs üzerinde nötr hizada tut.',
    'Dirsekleri ~45° açıda tutarak dambılları göğüs yanlarına kadar kontrollü indir.',
    'En altta göğüste gerilimi hissedip dambılları hafifçe içe doğru yaklaşan yayla yukarı it.',
  ],
  'incline-bench-press': [
    'Sehpayı 30° civarı eğime ayarla, kürek kemiklerini geriye kilitle.',
    'Barı köprücük kemiğinin hemen altına (üst göğüs hizasına) kontrollü indir.',
    'Omuzları öne yuvarlamadan üst göğsü sıkarak barı dikey hatta yukarı it.',
  ],
  'incline-dumbbell-press': [
    '30° eğimli sehpada göğsü yukarı çıkar, ayakları yere sağlam bas.',
    'Dambılları üst göğsün dış yanlarına kadar tam esnemeyle kontrollü indir.',
    'Bilekleri dik tutarak ağırlıkları üst göğüs üzerinde dengeli şekilde birleştirmeden it.',
  ],
  'decline-bench-press': [
    'Bacaklarını ayak silindirlerine sabitle, kürek kemiklerini sehpaya kilitle.',
    'Barı alt göğüs hizasına kontrollü indir; dirsekleri gövdeye yakın (~45°) tut.',
    'Kalçayı kaldırmadan barı dengeli biçimde başlangıç pozisyonuna it.',
  ],
  'chest-press-machine': [
    'Koltuk yüksekliğini tutamaçlar orta göğüs hizasına gelecek şekilde ayarla.',
    'Sırtını ve kürek kemiklerini mindere yaslı tutarak kolları öne doğru it.',
    'Dirsekleri sert kilitlemeden geri dönüşte göğüste kontrollü gerilim koru.',
  ],
  'push-ups-bw': [
    'Eller omuz genişliğinden biraz açık; baştan topuklara düz bir plank hattı koru.',
    'Karın ve kalçayı sıkarak göğsü yere yakınlaşana kadar dirsekleri ~45° açıda indir.',
    'Belini çökertmeden zemini iterek göğsü tam sıkıştırma noktasına çık.',
  ],
  'push-ups-weighted': [
    'Ağırlık plakasını veya yeleği üst sırt/kürek kemiği hizasında dengeli sabitle.',
    'Gövde hattını bozmadan göğsü yere yakın seviyeye kadar kontrollü indir.',
    'Core gerginliğini koruyarak güçlü ve dengeli itişle başlangıç plankına dön.',
  ],
  'cable-cross-over': [
    'Kablo makaralarını omuz üstü hizaya ayarla, bir adım öne çıkıp hafifçe öne eğil.',
    'Dirseklerde hafif ve sabit bir bükülme koruyarak kolları geniş yayda aç.',
    'Eller alt göğüs önünde yaklaşırken göğsü 1 saniye güçlüce sıkıp kontrollü geri aç.',
  ],
  'dumbbell-flyes': [
    'Kürek kemiklerini sehpaya kilitle, dambılları avuç içleri birbirine bakacak şekilde tut.',
    'Dirsek açısını sabit (hafif bükülü) tutarak kolları göğüs seviyesinde yana doğru genişçe aç.',
    'Aşırı derine inmeden göğüs kaslarıyla ağırlıkları kavisli bir hareketle yukarı topla.',
  ],
  'pec-deck-fly': [
    'Koltuk ayarını kolların göğüs hizasında yatay olacağı yüksekliğe getir.',
    'Sırtını mindere sabitle, omuzları aşağıda tutarak kolları öne doğru kavisle getir.',
    'Ortada göğsü kısa süre sıkıp açılışta ağırlık plakalarını çarpmadan kontrollü dön.',
  ],
  'arnold-press': [
    'Başlangıçta dambılları çene/üst göğüs önünde avuç içlerin yüzüne bakacak şekilde tut.',
    'Yukarı iterken bilekleri akıcı biçimde dışa çevirip avuç içlerini öne baktır.',
    'Belini aşırı germe; inişte ağırlıkları kontrollü döndürerek başlangıç pozisyonuna dön.',
  ],
  'dumbbell-shoulder-press': [
    'Sırtını dik sehpaya yasla, karın kaslarını sıkıp dambılları kulak hizasında başlat.',
    'Dirsekleri gövdeyle hafif öne açılı tutarak ağırlıkları baş üstüne dik hatta it.',
    'Yukarıda dambılları birbirine çarpmadan kontrollü şekilde omuz hizasına geri indir.',
  ],
  'overhead-press': [
    'Kalça ve karın kaslarını sık; barı köprücük kemiği üzerinde dirsekler hafif önde başlat.',
    'Başını hafif geri alıp barı yüzünün önünden dikey hatta baş üstüne it.',
    'Bar baş üstüne çıktığında gövdeni dengede kilitle, inişte kontrollü biçimde göğse dön.',
  ],
  'shoulder-press': [
    'Sehpada ayaklarını yere sağlam bas ve gövdeni dik konumda sabitle.',
    'Barı çene/üst köprücük hizasından dirsekler bileklerin altında olacak şekilde yukarı it.',
    'Bel boşluğunu büyütmeden ağırlığı kontrollü indirip omuzlarda sürekli gerilim koru.',
  ],
  'shoulder-press-machine': [
    'Koltuk yüksekliğini tutamaçlar kulak/omuz hizasına gelecek biçimde ayarla.',
    'Sırtını mindere yaslı tutup kolları baş üstüne doğru dengeli biçimde it.',
    'Dirsekleri sert kilitlemeden inişte plakaları çarpmadan kontrollü geri dön.',
  ],
  'behind-the-neck-press': [
    'Omuz mobilite sınırın elverdiği ölçüde geniş tutuşla yalnızca konforlu derinliğe in.',
    'Gövdeyi dik ve başı nötr tutarak barı kontrollü şekilde ense hizasından yukarı it.',
    'Ağrı veya zorlanma hissedersen ön omuz press varyasyonlarını tercih et.',
  ],
  'face-pulls': [
    'Makarayı yüz hizasına ayarla; bir adım geri çıkıp halat uçlarını dengeli kavra.',
    'Halatı alnına/kulak yanlarına doğru çekerken dirsekleri yukarıda ve geniş açıda tut.',
    'Son noktada bilekleri dışa döndürüp arka omuzları 1 saniye sıkıp kontrollü bırak.',
  ],
  'upright-row': [
    'Barı omuz genişliğinde üstten tut; gövdeyi dik ve core bölgesini sıkı tut.',
    'Hareketi bileklerle değil dirseklerle yöneterek dirsekleri yana ve yukarı kaldır.',
    'Barı göğüs üstü hizasına çıkarıp omuzları sıkıştırmadan kontrollü geri indir.',
  ],
  'dumbbell-front-raises': [
    'Dambılları uyluk önünde başlat; gövdeyi sallamadan sabit duruş koru.',
    'Dirseklerde hafif ve sabit bükülme ile ağırlıkları omuz hizasına kadar öne kaldır.',
    'Üst noktada kısa süre durup ön omuzlarda gerilimle kontrollü biçimde indir.',
  ],
  'cable-lateral-raises': [
    'Kablo makarasını en alt seviyeye ayarla; tek kolla gövdenin önünden D-tutamaçı kavra.',
    'Omuzu yukarı silkmek yerine kolu yana doğru omuz hizasına kadar geniş yayla aç.',
    'İnişte plakaları yere oturtmadan yan omuzda sürekli gerilimi koru.',
  ],
  'lateral-raises': [
    'Ayaklar omuz genişliğinde dik dur; dambılları gövdenin hafif yanında başlat.',
    'Dirsekleri hafif bükülü tutarak kolları omuz hizasına kadar yana doğru kaldır.',
    'İvmeyi kesip ağırlıkları yavaş ve kontrollü şekilde başlangıç seviyesine indir.',
  ],
  'cable-rear-delt-fly': [
    'Makaraları omuz hizasına getirip karşı kabloları göğüs önünde hafif çapraz kavra.',
    'Gövdeyi sabit tutarak kolları yatay yayda geriye doğru genişçe aç.',
    'Bitişte arka omuzları kısa süre sıkıp dönüşte gerilimi kaybetme.',
  ],
  'rear-delt-fly': [
    'Göğsünü mindere sabitle; koltuk yüksekliğini kolların yatay olacağı şekilde ayarla.',
    'Dirsekleri hafif bükülü koruyarak kolları geriye doğru kontrollü yayla aç.',
    'Kürek kemiklerini aşırı sıkmadan arka omuzlara odaklanıp yavaşça başlangıca dön.',
  ],
  'dumbbell-rear-delt-fly': [
    'Dizleri hafif büküp sırtı düz tutarak gövdeyi yaklaşık 45–50° öne eğ.',
    'Dambılları göğüs altında başlatıp kolları yana doğru geniş bir yayda kaldır.',
    'Gövdeden savurma yapmadan arka omuzlarda 1 saniye sıkıştırmayla kontrollü indir.',
  ],
  'bicep-curl': [
    'Dirsekleri gövde yanlarına sabitle; barı omuz genişliğinde alttan (supine) kavra.',
    'Belden ivme almadan barı omuz hizasına kadar akıcı bir yayla kaldır.',
    'Üst noktada biceps kaslarını sıkıp kontrollü ve yavaş inişle başlangıca dön.',
  ],
  'cable-bicep-curl': [
    'Makarayı en alt seviyeye ayarla; bir adım geri çıkıp kabloda sürekli gerilim oluştur.',
    'Dirsekleri kaburga hizasında sabit tutarak kısa barı üst göğse doğru kaldır.',
    'Plakaları yere oturtmadan inişte yavaşça gerilim altında kolları aç.',
  ],
  'concentration-curl': [
    'Sehpada bacaklarını geniş açıp öne eğil; çalışan dirseğini uyluğun iç kısmına yasla.',
    'Dambılı bacak arasından savurmadan omuz hizasına kadar tek kolla kontrollü kaldır.',
    'Tepe noktada kısa süre sıkıp dirseği tamamen kilitli bırakmadan geri indir.',
  ],
  'incline-dumbbell-curl': [
    'Sehpayı yaklaşık 45° eğime ayarla; sırtını yaslayıp kolları dikey sarkıtarak esnet.',
    'Dirsekleri gövdenin gerisinde sabit tutarak dambılları omuzlara doğru kaldır.',
    'İnişte kontrollü şekilde tam esnemeye dönüp omuzları öne yuvarlama.',
  ],
  'seated-dumbbell-biceps-curl': [
    'Dik sehpaya yaslanıp gövde sallanmasını kes; dambılları yanlarda başlat.',
    'Avuç içlerini öne çevirerek dirsekleri sabit tutup ağırlıkları omuz hizasına kaldır.',
    'Her tekrarı kontrollü negatif faz ile tamamlayıp başlangıca dön.',
  ],
  'wide-grip-barbell-biceps-curl': [
    'Barı omuz genişliğinden belirgin şekilde geniş, alttan tutuşla kavra.',
    'Dirsekleri gövdeye yakın tutup barı üst göğse doğru dengeli şekilde kaldır.',
    'Bilekleri düz koruyarak özellikle iç biceps başındaki kasılmaya odaklan.',
  ],
  'hammer-curl': [
    'Dambılları nötr tutuşta (başparmaklar yukarı bakacak şekilde) gövde yanında tut.',
    'Dirsekleri sabit tutarak bilekleri döndürmeden ağırlıkları omuz önüne kaldır.',
    'Brachialis ve ön kol aktivasyonunu korumak için kontrollü şekilde indir.',
  ],
  'preacher-curl': [
    'Üst kollarını açılı Preacher mindere tamamen yasla; koltukaltların üst kenara otursun.',
    'Barı omuzlara doğru kaldırırken dirseklerini minderden ayırma.',
    'Alt noktada dirsekleri sert kilitlemeden kontrollü esnemeyle tekrar et.',
  ],
  'preacher-curl-dumbbell': [
    'Çalışan kolunun arka kısmını Preacher minderine tamamen sabitle.',
    'Tek kolla dambılı omuz hizasına kadar kontrollü kaldır ve tepede sık.',
    'İnişte gerilimi koruyarak yavaşça açıp iki kolu dengeli çalıştır.',
  ],
  'preacher-curl-z-bar': [
    'Z-Bar’ı açılı iç kıvrımlardan kavrayıp bileklerini rahat konumda tut.',
    'Üst kolları minderde sabit tutarak barı kontrollü yayla yukarı kaldır.',
    'Dirsekleri aşırı esnetip kilitlemeden akıcı tempoyla başlangıca dön.',
  ],
  'preacher-curl-machine': [
    'Koltuk yüksekliğini dirseklerin minder ekseniyle hizalanacak şekilde ayarla.',
    'Tutamaçları kavrayıp kolları üst noktaya kadar sabit gerilimle kaldır.',
    'Plakaları çarpmadan yavaş inişle hareketi tamamla.',
  ],
  'reverse-curl': [
    'Barı omuz genişliğinde üstten (pronasyon) tutuşla kavra; bileklerini düz tut.',
    'Dirsekleri yanlarda sabit tutup barı göğüs üstüne doğru kontrollü kaldır.',
    'Ön kol ve brachioradialis odaklı kasılmayı koruyarak yavaşça indir.',
  ],
  'barbell-row': [
    'Sırtı düz ve nötr tutarak gövdeyi yaklaşık 45° öne eğ; dizleri hafif bük.',
    'Barı omuz genişliğinde üstten kavrayıp dirsekleri geriye çekerek alt göğse/üst karna getir.',
    'Üst noktada kanat ve orta sırtı sıkıp barı kontrollü şekilde diz altına indir.',
  ],
  'pull-ups-bw': [
    'Barı omuz genişliğinden biraz geniş üstten tutuşla kavrayıp tam sarkma pozisyonunda başla.',
    'Kürek kemiklerini aşağı bastırarak göğsünü bara doğru çek; dirsekleri yan-aşağı yönlendir.',
    'Çene barı geçtiğinde kısa süre sıkıp kolları kontrollü şekilde başlangıca uzat.',
  ],
  'weighted-pull-up': [
    'Ağırlık kemerini bele sabitleyip plakanın bacak arasında sallanmadan durmasını sağla.',
    'Geniş üstten tutuşla gövdeyi dik tutarak göğsünü bara doğru güçlü biçimde çek.',
    'Ek yükte omuzları korumak için iniş fazını yavaş ve tam kontrollü tamamla.',
  ],
  'chin-ups-bw': [
    'Barı omuz genişliğinde alttan (supine) tutuşla kavrayıp tam sarkmadan başlat.',
    'Dirsekleri gövde önüne ve aşağıya çekerek çeneni bar seviyesinin üstüne çıkar.',
    'Hem kanat hem biceps gerilimini korumak için kontrollü şekilde aşağı in.',
  ],
  'chin-ups-weighted': [
    'Ağırlık kemerindeki plakayı sabitleyip barı omuz genişliğinde alttan kavra.',
    'Core kaslarını sıkarak sallanmadan çeneni bar üstüne çek; dirsekleri gövdeye yakın tut.',
    'Alt noktada omuzları gevşek bırakmadan akıcı tempoyla tekrara geç.',
  ],
  'scapular-pull-ups-bw': [
    'Barı üstten kavrayıp dirseklerini hareket boyunca tamamen düz (kilitli) tut.',
    'Omuzları kulaklardan uzağa aşağı bastırarak kürek kemiklerini birbirine yaklaştır.',
    'Üst noktada 1 saniye bekleyip kontrollü şekilde pasif sarkma pozisyonuna dön.',
  ],
  'scapular-pull-ups-weighted': [
    'Ağırlık kemeriyle bara asılıp dirseklerini hareket boyunca tamamen düz (kilitli) tut.',
    'Ağırlığı sallamadan omuzlarını aşağı ve geriye bastırarak kürek kemiklerini sıkıştır.',
    'Üst noktada kısa süre bekleyip kontrollü şekilde pasif sarkma pozisyonuna in.',
  ],
  'dumbbell-row': [
    'Boş dizini ve elini düz sehpaya yerleştirip sırtını yere paralel ve düz sabitle.',
    'Çalışan kolundaki dambılı savurmadan dirseğini kalçaya doğru geriye ve yukarı çek.',
    'Üstte kanat kasını sıkıp kolu kontrollü şekilde aşağı uzatarak esnet.',
  ],
  'barbell-shrugs': [
    'Barı omuz genişliğinde üstten kavrayıp kollar tamamen düz şekilde dik dur.',
    'Dirsekleri bükmeden omuzlarını doğrudan kulaklarına doğru dikey yukarı kaldır.',
    'Tepe noktada üst trapezi 1 saniye sıkıp ağırlığı yavaşça aşağı bırak.',
  ],
  'dumbbell-shrugs': [
    'Dambılları gövde yanlarında tutup kollar düz şekilde omuzları gevşek bırakarak başla.',
    'Omuzları öne veya arkaya yuvarlamadan dikey hatta yukarı kulaklara doğru çek.',
    'Üstte kısa süre sıkıştırıp kontrollü inişle başlangıç seviyesine dön.',
  ],
  'chest-supported-dumbbell-scapular-retraction': [
    'Göğsünü yaklaşık 30° eğimli sehpaya yasla; kollarını dambıllarla yere dik sarkıt.',
    'Dirsekleri tamamen düz tutarak sadece kürek kemiklerini omurgaya doğru sıkıştır.',
    'Üstte 1 saniye tutup kontrollü şekilde omuzların aşağı esnemesine izin ver.',
  ],
  'inverted-row-bw': [
    'Alçak barın altında topuklar yerde, gövde baştan ayağa düz çizgide asılarak başla.',
    'Dirsekleri geriye ve aşağı çekerek göğsünü bara doğru yaklaştır; kalçayı düşürme.',
    'Üst sırtı sıkıp kolları kontrollü şekilde başlangıç pozisyonuna uzat.',
  ],
  'hyperextension-bw': [
    'Kalça pedini kasık hizasının hemen altına ayarla ve kollarını göğsünde X şeklinde çaprazla.',
    'Belini yuvarlamadan ve düz tutarak kalçadan öne kontrollü şekilde eğil.',
    'Üst noktada gövdeni bacaklarla aynı düz çizgiye kadar kaldır; beli geriye fazla bükme.',
  ],
  'hyperextension-weighted': [
    'Ağırlık plakasını kollarınla göğsüne sıkıca sar ve kalçanı pedin üzerine sabitle.',
    'Omurganı nötr ve düz tutarak plakayla birlikte kalçadan öne kontrollü in.',
    'Belini aşırı geriye bükmeden gövdeni bacaklarla aynı hizaya kadar yukarı kaldır.',
  ],
  'bent-over-row': [
    'İki dambılı kavrayıp dizleri hafif bük ve düz sırtla kalçadan yaklaşık 45° öne eğil.',
    'Dambılları savurmadan dirsekleri gövdeye yakın tutup kalçaya doğru geriye ve yukarı çek.',
    'Üstte kürek kemiklerini sıkıp kolları kontrollü şekilde aşağı uzat.',
  ],
  'scapular-push-ups-bw': [
    'Şınav plank pozisyonunda elleri omuz hizasına koy ve dirsekleri tamamen düz (kilitli) tut.',
    'Dirsekleri bükmeden göğsü yere yaklaştırarak kürek kemiklerini birbirine yaklaştır.',
    'Üst sırtı yukarı itip kürek kemiklerini dışa açarak serratus kasını güçlü şekilde sık.',
  ],
  'scapular-push-ups-weighted': [
    'Ağırlık plakasını üst sırtına dengeli yerleştir ve dirsekleri hareket boyunca kilitli tut.',
    'Plakayı kontrol ederek göğsü hafifçe aşağı bırakıp kürek kemiklerini yaklaştır.',
    'Dirsekleri bükmeden üst sırtı yukarı iterek plakayı kaldır ve serratus kasını aktive et.',
  ],
  deadlift: [
    'Ayaklarını barın altına yerleştirip sırtını tamamen düz kilitle; omuzların barın hafif önünde olsun.',
    'Barı kaval ve uyluklara yakın sürterek bacaklarla yeri itip kalça ve dizleri birlikte aç.',
    'Üst noktada beli geriye bükmeden dik dur; inişte kalçayı geriye itip barı kontrollü bırak.',
  ],
  squat: [
    'Barı üst trapezlerine dengeli yerleştir; ayakların omuz genişliğinden hafif açık ve uçlar dışa dönük olsun.',
    'Dizleri ayak uçları yönünde açarak göğsünü dik tutup kalçanı kontrollü şekilde paralel altına indir.',
    'Topuk ve orta ayaktan eşit iterek kalça ve göğsü aynı anda yukarı kaldır.',
  ],
  'bodyweight-squat': [
    'Ayaklarını omuz genişliğinde yerleştir, kollarını denge için öne uzatıp göğsünü dik tut.',
    'Topukları yerden kaldırmadan kalçanı diz hizasının altına kadar kontrollü şekilde indir.',
    'Dizleri içe kaçırmadan bacaklarını güçlüce itip dik başlangıç pozisyonuna dön.',
  ],
  'front-squat': [
    'Barı ön omuzlarına oturtup dirseklerini öne ve yukarıda yüksek tutarak gövdeni sabitle.',
    'Sırtını dik koruyarak kalçanı dizlerinin arasına doğru derin ve kontrollü şekilde indir.',
    'Dirsekleri düşürmeden topuklardan iterek başlangıç pozisyonuna güçlüce kalk.',
  ],
  'dip-squat-weighted': [
    'İki dambılı gövde yanlarında düz kollarla tutup göğsünü dik ve merkez bölgeni sıkı tut.',
    'Dizleri ayak uçlarıyla hizalayarak dambıllar bacak yanlarından inerken derine otur.',
    'Topuklardan dengeli iterek dambılları savurmadan kontrollü şekilde ayağa kalk.',
  ],
  'goblet-squat': [
    'Tek dambılı göğüs hizasında dik tut; iki avucunla üst plakanın altından kavra ve dirsekleri yakın tut.',
    'Dirseklerin diz içlerine inene kadar göğsünü dik ve topuklarını yerde tutarak derin çömel.',
    'Tüm ayak tabanıyla yeri itip sırtını dik koruyarak başlangıç pozisyonuna dön.',
  ],
  'bulgarian-split-squat-bw': [
    'Arka ayağının üstünü sehpaya yerleştir ve öndeki ayağını dengeli bir adım mesafesine al.',
    'Gövdeni hafif öne eğik ama düz tutarak arka dizini yere yaklaşana dek kontrollü indir.',
    'Öndeki bacağın topuğundan iterek kalça ve ön bacağı sıkıp yukarı kalk.',
  ],
  'bulgarian-split-squad': [
    'İki dambılı yanlarında sabit tutup arka ayağının üstünü sehpaya dengeli şekilde yasla.',
    'Ön dizini ayak ucu yönünde kontrol ederek arka dizin yere yaklaşana dek aşağı in.',
    'Dambılları sallamadan öndeki ayağın topuğundan itip başlangıç seviyesine dön.',
  ],
  'romanian-deadlift': [
    'Ayaklarını kalça genişliğinde yerleştir; dizleri çok hafif bükülü kilitle ve barı uyluk önünde tut.',
    'Belini düz tutup barı bacaklara sürterek kalçanı mümkün olduğunca geriye doğru it.',
    'Arka bacakta derin gerginlik hissedince kalçanı öne sıkıp kontrollü şekilde dik duruşa gel.',
  ],
  'glute-bridge-bw': [
    'Sırtüstü uzan, dizlerini bük ve ayaklarını kalçadan rahat bir mesafede yere düz bas.',
    'Belini aşırı çukurlaştırmadan kalçanı sıkarak diz-kalça-omuz düz çizgi olana dek yukarı it.',
    'Üst noktada 1 saniye kalçayı sıkıp kontrollü şekilde başlangıç pozisyonuna indir.',
  ],
  'glute-bridge': [
    'Sırtüstü uzanıp barı kalça kıvrımına dengeli yerleştir ve iki elinle sabitle.',
    'Topuklardan yeri iterek kalçanı güçlüce yukarı kaldırıp üst noktada kalçayı sık.',
    'Ağırlığı kontrol altında tutarak kalçanı yavaşça yere doğru indir.',
  ],
  'step-up': [
    'Dambılları yanlarında tutup öndeki ayağını tamamen sehpaya yerleştir; gövdeni dik tut.',
    'Arka bacaktan zıplamadan öndeki topuktan iterek kontrollü şekilde sehpa üzerine çık.',
    'Yukarıda kısa süre denge kurup arka ayağını yavaşça ve sessizce yere indir.',
  ],
  'calf-raises-bw': [
    'Ayak uçlarını basamak kenarına koy, dizlerini düz tut ve topuklarını aşağı sarkıtarak esnet.',
    'Zıplamadan ayak parmak köklerinden yeri iterek mümkün olduğunca yükseğe kalk.',
    'Üst noktada baldırları 1 saniye sıkıp topukları kontrollü şekilde aşağı indir.',
  ],
  'calf-raises': [
    'İki dambılı gövde yanlarında düz kollarla tutup ayak uçlarını basamak kenarına yerleştir.',
    'Dizlerini bükmeden topuklarını tam esneme noktasına indirip bekle.',
    'Parmak uçlarına güçlüce yükselerek üstte baldırları sık ve yavaşça iniş yap.',
  ],
  'standing-calf-raise-barbell': [
    'Barı üst trapezlerine dengeli yerleştir; ayak uçların basamak kenarında, sırtın dik olsun.',
    'Belini oynatmadan topuklarını basamağın altına kontrollü şekilde indirerek baldırı esnet.',
    'Ayağını tamamen parmak uçlarına yükseltip üstte 1 saniye sıkıştır.',
  ],
  'seated-calf-raise': [
    'Diz pedini alt uyluklarının hemen üzerine sıkıca ayarla ve ayak uçlarını platforma bas.',
    'Topuklarını platformun altına kadar kontrollü indirip soleus kasını derinlemesine esnet.',
    'Parmak uçlarından iterek pedi mümkün olduğunca yükseğe kaldır ve üstte kısa süre bekle.',
  ],
  'smith-machine-calf-raise': [
    'Ayak uçlarını basamağa yerleştirip Smith barını üst trapezlerine dengeli şekilde al.',
    'Dizlerini kilitli ama yumuşak tutarak topuklarını tam aşağı indirip esnet.',
    'Dikey hat boyunca parmak uçlarına yüksel, baldırları sık ve kontrollü şekilde dön.',
  ],
  'cable-hip-adduction': [
    'Ayak bileği kayışını alt makaraya bağla ve denge için dikey gövdeyi elinle destekle.',
    'Çalışan bacağını düz tutup gövdeyi yana eğmeden destek bacağının önünden içe doğru çek.',
    'İç noktada 1 saniye sıkıp bacağını kontrollü şekilde dışa açarak başlangıca dön.',
  ],
  'machine-adductor': [
    'Sırtını yaslayıp tutacakları kavra; bacaklarını kontrollü şekilde geniş açarak esnet.',
    'Sırt ve kalçanı koltuktan ayırmadan iç uyluklarınla pedleri merkeze doğru sıkıştır.',
    'Tepe noktada 1 saniye bekleyip ağırlığı çarptırmadan yavaşça başlangıç açıklığına dön.',
  ],
  'dips-bw': [
    'Paralel barları sağlam kavrayıp gövdeni dik tut; omuzlarını kulaklardan uzağa aşağı bastır.',
    'Dirsekleri gövdeye yakın ve geriye doğru bükerek kolların ~90° açısına kadar kontrollü in.',
    'Belini savurmadan arka kolları güçlüce sıkarak kollarını tam düz konuma it.',
  ],
  'dips-weighted': [
    'Ağırlık kemerini bele sabitleyip plakanın bacak arasında sallanmadan dikey asılmasını sağla.',
    'Gövdeyi dik ve dengeli koruyarak dirsekler ~90° olana dek kontrollü şekilde alçal.',
    'Ek yükte omuzları korumak için gövdeyi öne düşürmeden triceps gücüyle tepeye it.',
  ],
  'skull-crushers': [
    'Düz sehpaya sırtüstü uzanıp Z-Bar’ı dar üstten tutuşla kavra; ayaklarını yere sağlam bas.',
    'Üst kolları hafif geriye eğik sabit tutup dirseklerden bükerek barı alnın üzerine indir.',
    'Dirsekleri yana açmadan yalnızca ön kolları uzatıp tepe noktada triceps kasını sık.',
  ],
  'cable-rope-overhead-tricep-extension': [
    'Kablo sütununa sırtını dönüp bir adım öne çık; gövdeni hafif öne eğerek halatı baş arkasında kavra.',
    'Üst kolları başının iki yanında sabit tutarak dirsekleri derin esnemeye kadar bük.',
    'Dirsekleri oynatmadan ön kolları ileri-yukarı tam uzatıp halat uçlarını hafifçe dışa aç.',
  ],
  'tricep-push-down': [
    'Kablo istasyonuna yüzünü dönüp düz barı omuz genişliğinde üstten (pronasyon) kavra.',
    'Dirseklerini kaburga yanlarına sabitle; hareket boyunca öne veya arkaya oynatma.',
    'Ön kollarını uyluk önüne kadar tam indirip alt noktada triceps kaslarını 1 saniye sık.',
  ],
  'close-grip-bench-press': [
    'Barı omuz genişliğinde dar tutuşla kavra; kürek kemiklerini sehpaya geriye kilitle.',
    'Dirseklerini gövdeye yakın tutarak barı alt göğüs hizasına kontrollü şekilde indir.',
    'Bileklerini dik koruyarak barı triceps gücüyle dikey hatta yukarı it.',
  ],
  'dumbbell-kickbacks': [
    'Destek elini ve dizini sehpaya sabitle; sırtını yere paralel ve düz konumda tut.',
    'Çalışan üst kolunu gövde yanında yere paralel kilitleyip dirseğini 90° açıda başlat.',
    'Üst kolu hiç indirmeden ön kolunu tam geriye uzatıp tepe noktada triceps kasını sık.',
  ],
  'overhead-tricep-extension': [
    'Ayakta dik durup boş elini beline koy; dambıl tutan üst kolunu kulağının yanında dik sabitle.',
    'Dirseğini yana açmadan dambılı başının arkasına doğru derin esnemeye kadar kontrollü indir.',
    'Gövdeyi geriye bükmeden kolunu dikey olarak baş üstüne tam uzatıp triceps kasını sık.',
  ],
  'kettlebell-swings': [
    'Ayaklarını omuz genişliğinden hafif açık bas; kettlebell’i iki elle kavrayıp kalçanı geriye it.',
    'Sırtını düz koruyarak belinden değil kalça itişiyle patlayıcı şekilde dik duruşa geç.',
    'Kettlebell göğüs hizasına kollarla değil kalça ivmesiyle çıkmalı; inişte kontrollü kalça menteşesine dön.',
  ],
  'cable-crunches': [
    'Kablo istasyonu önünde diz çöküp kalçanı diz hizasında dik tut; halat uçlarını kulak yanlarında sabitle.',
    'Kalçanı topuklara oturmadan omurganı öne-aşağı bükerek dirseklerini uyluklarına yaklaştır.',
    'Alt noktada karın kaslarını 1 saniye güçlüce sıkıp kontrollü şekilde başlangıç uzamasına dön.',
  ],
  'seated-crunch': [
    'Ayaklarını alt silindirlere takıp sırtını mindere yasla; üst tutacakları omuz yanlarında kavra.',
    'Kollarla çekmek yerine karın kaslarını sıkarak gövdeni öne-aşağı doğru kontrollü biçimde bük.',
    'Ağırlık plakalarını çarptırmadan yavaşça açılarak karında sürekli gerilim koru.',
  ],
  'russian-twist': [
    'Oturup gövdeni ~45° geriye yasla; dizlerini büküp ayaklarını yerden hafif kaldırarak denge kur.',
    'Ellerini göğüs önünde kenetleyip sırtını düz tutarak gövdeni sağa ve sola kontrollü döndür.',
    'Sadece kollarını değil tüm omuz ve göğüs kafesini çevirerek yan karın kaslarını aktif tut.',
  ],
  'weighted-russian-twist': [
    'Plakayı iki elle kenarlarından sıkıca kavra; gövdeni ~45° geriye yaslayıp ayaklarını dengede tut.',
    'Belini yuvarlamadan ve plaka ivmesine kapılmadan gövdeni sağ ve sol kalça yanına kontrollü döndür.',
    'Her dönüşün sonunda yan karın ve ön karın kaslarını kısa süre sıkıştırarak ritmini koru.',
  ],
};

const EXACT_NAME_TO_MEDIA_ID: Record<string, ExerciseMediaId> = {
  'bench press': 'bench-press',
  'dumbbell bench press': 'dumbbell-bench-press',
  'incline bench press': 'incline-bench-press',
  'incline dumbbell press': 'incline-dumbbell-press',
  'decline bench press': 'decline-bench-press',
  'chest press machine': 'chest-press-machine',
  'push ups': 'push-ups-bw',
  'cable cross over': 'cable-cross-over',
  'cable crossover': 'cable-cross-over',
  'dumbbell flyes': 'dumbbell-flyes',
  'pec deck fly': 'pec-deck-fly',
  'arnold press': 'arnold-press',
  'dumbbell shoulder press': 'dumbbell-shoulder-press',
  'overhead press': 'overhead-press',
  'shoulder press': 'shoulder-press',
  'shoulder press machine': 'shoulder-press-machine',
  'behind the neck press': 'behind-the-neck-press',
  'face pulls': 'face-pulls',
  'upright row': 'upright-row',
  'dumbbell front raises': 'dumbbell-front-raises',
  'cable lateral raises': 'cable-lateral-raises',
  'lateral raises': 'lateral-raises',
  'cable rear delt fly': 'cable-rear-delt-fly',
  'reverse pec deck fly': 'rear-delt-fly',
  'rear delt fly': 'rear-delt-fly',
  'dumbbell reverse fly': 'dumbbell-rear-delt-fly',
  'dumbbell rear delt fly': 'dumbbell-rear-delt-fly',
  'barbell biceps curl': 'bicep-curl',
  'bicep curl': 'bicep-curl',
  'cable bicep curl': 'cable-bicep-curl',
  'concentration curl': 'concentration-curl',
  'incline dumbbell curl': 'incline-dumbbell-curl',
  'seated dumbbell biceps curl': 'seated-dumbbell-biceps-curl',
  'wide biceps curl (barbell)': 'wide-grip-barbell-biceps-curl',
  'wide grip barbell biceps curl': 'wide-grip-barbell-biceps-curl',
  'hammer curl': 'hammer-curl',
  'preacher curl': 'preacher-curl',
  'preacher curl (dumbbell)': 'preacher-curl-dumbbell',
  'preacher curl (z bar)': 'preacher-curl-z-bar',
  'preacher curl z bar': 'preacher-curl-z-bar',
  'preacher curl machine': 'preacher-curl-machine',
  'barbell row': 'barbell-row',
  'pull ups': 'pull-ups-bw',
  'pull ups (barfiks)': 'pull-ups-bw',
  'pull ups barfiks': 'pull-ups-bw',
  'pull up': 'pull-ups-bw',
  'weighted pull up': 'weighted-pull-up',
  'weighted pull up (barfiks)': 'weighted-pull-up',
  'weighted pull up barfiks': 'weighted-pull-up',
  'weighted pull ups': 'weighted-pull-up',
  'chin ups': 'chin-ups-bw',
  'chin up': 'chin-ups-bw',
  'weighted chin ups': 'chin-ups-weighted',
  'weighted chin up': 'chin-ups-weighted',
  'scapular pull ups': 'scapular-pull-ups-bw',
  'scapular pull up': 'scapular-pull-ups-bw',
  'weighted scapular pull ups': 'scapular-pull-ups-weighted',
  'weighted scapular pull up': 'scapular-pull-ups-weighted',
  'scapular pull ups weighted': 'scapular-pull-ups-weighted',
  'dumbbell row': 'dumbbell-row',
  'barbell shrugs': 'barbell-shrugs',
  'barbell shrug': 'barbell-shrugs',
  'dumbbell shrugs': 'dumbbell-shrugs',
  'dumbbell shrug': 'dumbbell-shrugs',
  'chest supported dumbbell scapular retraction': 'chest-supported-dumbbell-scapular-retraction',
  'inverted row': 'inverted-row-bw',
  hyperextension: 'hyperextension-bw',
  'back extension': 'hyperextension-bw',
  'weighted hyperextension': 'hyperextension-weighted',
  'hyperextension weighted': 'hyperextension-weighted',
  'bent over row': 'bent-over-row',
  'bent-over row': 'bent-over-row',
  'scapular push ups': 'scapular-push-ups-bw',
  'scapular push up': 'scapular-push-ups-bw',
  'weighted scapular push ups': 'scapular-push-ups-weighted',
  'weighted scapular push up': 'scapular-push-ups-weighted',
  deadlift: 'deadlift',
  'barbell deadlift': 'deadlift',
  squat: 'squat',
  'barbell squat': 'squat',
  'back squat': 'squat',
  'dip squat': 'bodyweight-squat',
  'bodyweight squat': 'bodyweight-squat',
  'front squat': 'front-squat',
  'barbell front squat': 'front-squat',
  'weighted dip squat': 'dip-squat-weighted',
  'goblet squat': 'goblet-squat',
  'bulgarian split squat': 'bulgarian-split-squat-bw',
  'weighted bulgarian split squat': 'bulgarian-split-squad',
  'romanian deadlift': 'romanian-deadlift',
  rdl: 'romanian-deadlift',
  'glute bridge': 'glute-bridge-bw',
  'weighted glute bridge': 'glute-bridge',
  'barbell glute bridge': 'glute-bridge',
  'step up': 'step-up',
  'step-up': 'step-up',
  'dumbbell step up': 'step-up',
  'calf raises': 'calf-raises-bw',
  'calf raise': 'calf-raises-bw',
  'bodyweight calf raises': 'calf-raises-bw',
  'standing calf raise (dumbbell)': 'calf-raises',
  'standing calf raise dumbbell': 'calf-raises',
  'dumbbell calf raise': 'calf-raises',
  'standing calf raise (barbell)': 'standing-calf-raise-barbell',
  'standing calf raise barbell': 'standing-calf-raise-barbell',
  'barbell calf raise': 'standing-calf-raise-barbell',
  'seated calf raise': 'seated-calf-raise',
  'smith machine calf raise': 'smith-machine-calf-raise',
  'cable hip adduction': 'cable-hip-adduction',
  'seated adductor machine': 'machine-adductor',
  'adductor machine': 'machine-adductor',
  'hip adductor machine': 'machine-adductor',
  dips: 'dips-bw',
  'weighted dips': 'dips-weighted',
  'dips weighted': 'dips-weighted',
  'skull crushers': 'skull-crushers',
  'skull crusher': 'skull-crushers',
  'cable rope overhead tricep extension': 'cable-rope-overhead-tricep-extension',
  'tricep push down': 'tricep-push-down',
  'tricep pushdown': 'tricep-push-down',
  'triceps pushdown': 'tricep-push-down',
  'close grip bench press': 'close-grip-bench-press',
  'dumbbell kickbacks': 'dumbbell-kickbacks',
  'dumbbell kickback': 'dumbbell-kickbacks',
  'overhead tricep extension': 'overhead-tricep-extension',
  'kettlebell swings': 'kettlebell-swings',
  'kettlebell swing': 'kettlebell-swings',
  'cable crunches': 'cable-crunches',
  'cable crunch': 'cable-crunches',
  'seated crunch': 'seated-crunch',
  'seated ab crunch': 'seated-crunch',
  'ab crunch machine': 'seated-crunch',
  'russian twist': 'russian-twist',
  'weighted russian twist': 'weighted-russian-twist',
};

const EXACT_ID_TO_MEDIA_ID: Record<string, ExerciseMediaId> = {
  'bench-press': 'bench-press',
  bench_press: 'bench-press',
  'dumbbell-bench-press': 'dumbbell-bench-press',
  dumbbell_bench_press: 'dumbbell-bench-press',
  'incline-bench-press': 'incline-bench-press',
  incline_bench_press: 'incline-bench-press',
  'incline-dumbbell-press': 'incline-dumbbell-press',
  incline_dumbbell_press: 'incline-dumbbell-press',
  'decline-bench-press': 'decline-bench-press',
  decline_bench_press: 'decline-bench-press',
  'chest-press-machine': 'chest-press-machine',
  chest_press_machine: 'chest-press-machine',
  'push-ups-bw': 'push-ups-bw',
  push_ups_bw: 'push-ups-bw',
  'push-ups-weighted': 'push-ups-weighted',
  push_ups_weighted: 'push-ups-weighted',
  'cable-cross-over': 'cable-cross-over',
  cable_cross_over: 'cable-cross-over',
  'dumbbell-flyes': 'dumbbell-flyes',
  dumbbell_flyes: 'dumbbell-flyes',
  'pec-deck-fly': 'pec-deck-fly',
  pec_deck_fly: 'pec-deck-fly',
  'arnold-press': 'arnold-press',
  arnold_press: 'arnold-press',
  'dumbbell-shoulder-press': 'dumbbell-shoulder-press',
  dumbbell_shoulder_press: 'dumbbell-shoulder-press',
  'overhead-press': 'overhead-press',
  overhead_press: 'overhead-press',
  'shoulder-press': 'shoulder-press',
  shoulder_press: 'shoulder-press',
  'shoulder-press-machine': 'shoulder-press-machine',
  shoulder_press_machine: 'shoulder-press-machine',
  'behind-the-neck-press': 'behind-the-neck-press',
  behind_the_neck_press: 'behind-the-neck-press',
  'face-pulls': 'face-pulls',
  face_pulls: 'face-pulls',
  'upright-row': 'upright-row',
  upright_row: 'upright-row',
  'dumbbell-front-raises': 'dumbbell-front-raises',
  dumbbell_front_raises: 'dumbbell-front-raises',
  'cable-lateral-raises': 'cable-lateral-raises',
  cable_lateral_raises: 'cable-lateral-raises',
  'lateral-raises': 'lateral-raises',
  lateral_raises: 'lateral-raises',
  'cable-rear-delt-fly': 'cable-rear-delt-fly',
  cable_rear_delt_fly: 'cable-rear-delt-fly',
  'rear-delt-fly': 'rear-delt-fly',
  rear_delt_fly: 'rear-delt-fly',
  'dumbbell-rear-delt-fly': 'dumbbell-rear-delt-fly',
  dumbbell_rear_delt_fly: 'dumbbell-rear-delt-fly',
  'bicep-curl': 'bicep-curl',
  bicep_curl: 'bicep-curl',
  'cable-bicep-curl': 'cable-bicep-curl',
  cable_bicep_curl: 'cable-bicep-curl',
  'concentration-curl': 'concentration-curl',
  concentration_curl: 'concentration-curl',
  'incline-dumbbell-curl': 'incline-dumbbell-curl',
  incline_dumbbell_curl: 'incline-dumbbell-curl',
  'seated-dumbbell-biceps-curl': 'seated-dumbbell-biceps-curl',
  seated_dumbbell_biceps_curl: 'seated-dumbbell-biceps-curl',
  'wide-grip-barbell-biceps-curl': 'wide-grip-barbell-biceps-curl',
  wide_grip_barbell_biceps_curl: 'wide-grip-barbell-biceps-curl',
  'hammer-curl': 'hammer-curl',
  hammer_curl: 'hammer-curl',
  'preacher-curl': 'preacher-curl',
  preacher_curl: 'preacher-curl',
  'preacher-curl-dumbbell': 'preacher-curl-dumbbell',
  preacher_curl_dumbbell: 'preacher-curl-dumbbell',
  'preacher-curl-z-bar': 'preacher-curl-z-bar',
  preacher_curl_z_bar: 'preacher-curl-z-bar',
  'preacher-curl-machine': 'preacher-curl-machine',
  preacher_curl_machine: 'preacher-curl-machine',
  'barbell-row': 'barbell-row',
  barbell_row: 'barbell-row',
  'pull-ups-bw': 'pull-ups-bw',
  pull_ups_bw: 'pull-ups-bw',
  'weighted-pull-up': 'weighted-pull-up',
  weighted_pull_up: 'weighted-pull-up',
  'chin-ups-bw': 'chin-ups-bw',
  chin_ups_bw: 'chin-ups-bw',
  'chin-ups-weighted': 'chin-ups-weighted',
  chin_ups_weighted: 'chin-ups-weighted',
  'scapular-pull-ups-bw': 'scapular-pull-ups-bw',
  scapular_pull_ups_bw: 'scapular-pull-ups-bw',
  'scapular-pull-ups-weighted': 'scapular-pull-ups-weighted',
  scapular_pull_ups_weighted: 'scapular-pull-ups-weighted',
  'dumbbell-row': 'dumbbell-row',
  dumbbell_row: 'dumbbell-row',
  'barbell-shrugs': 'barbell-shrugs',
  barbell_shrugs: 'barbell-shrugs',
  'dumbbell-shrugs': 'dumbbell-shrugs',
  dumbbell_shrugs: 'dumbbell-shrugs',
  'chest-supported-dumbbell-scapular-retraction': 'chest-supported-dumbbell-scapular-retraction',
  chest_supported_dumbbell_scapular_retraction: 'chest-supported-dumbbell-scapular-retraction',
  'inverted-row-bw': 'inverted-row-bw',
  inverted_row_bw: 'inverted-row-bw',
  'hyperextension-bw': 'hyperextension-bw',
  hyperextension_bw: 'hyperextension-bw',
  'hyperextension-weighted': 'hyperextension-weighted',
  hyperextension_weighted: 'hyperextension-weighted',
  'bent-over-row': 'bent-over-row',
  bent_over_row: 'bent-over-row',
  'scapular-push-ups-bw': 'scapular-push-ups-bw',
  scapular_push_ups_bw: 'scapular-push-ups-bw',
  'scapular-push-ups-weighted': 'scapular-push-ups-weighted',
  scapular_push_ups_weighted: 'scapular-push-ups-weighted',
  deadlift: 'deadlift',
  squat: 'squat',
  'bodyweight-squat': 'bodyweight-squat',
  bodyweight_squat: 'bodyweight-squat',
  'front-squat': 'front-squat',
  front_squat: 'front-squat',
  'dip-squat-weighted': 'dip-squat-weighted',
  dip_squat_weighted: 'dip-squat-weighted',
  'goblet-squat': 'goblet-squat',
  goblet_squat: 'goblet-squat',
  'bulgarian-split-squat-bw': 'bulgarian-split-squat-bw',
  bulgarian_split_squat_bw: 'bulgarian-split-squat-bw',
  'bulgarian-split-squad': 'bulgarian-split-squad',
  bulgarian_split_squad: 'bulgarian-split-squad',
  'bulgarian-split-squat': 'bulgarian-split-squad',
  bulgarian_split_squat: 'bulgarian-split-squad',
  'romanian-deadlift': 'romanian-deadlift',
  romanian_deadlift: 'romanian-deadlift',
  'glute-bridge-bw': 'glute-bridge-bw',
  glute_bridge_bw: 'glute-bridge-bw',
  'glute-bridge': 'glute-bridge',
  glute_bridge: 'glute-bridge',
  'step-up': 'step-up',
  step_up: 'step-up',
  'calf-raises-bw': 'calf-raises-bw',
  calf_raises_bw: 'calf-raises-bw',
  'calf-raises': 'calf-raises',
  calf_raises: 'calf-raises',
  'standing-calf-raise-barbell': 'standing-calf-raise-barbell',
  standing_calf_raise_barbell: 'standing-calf-raise-barbell',
  'seated-calf-raise': 'seated-calf-raise',
  seated_calf_raise: 'seated-calf-raise',
  'smith-machine-calf-raise': 'smith-machine-calf-raise',
  smith_machine_calf_raise: 'smith-machine-calf-raise',
  'cable-hip-adduction': 'cable-hip-adduction',
  cable_hip_adduction: 'cable-hip-adduction',
  'machine-adductor': 'machine-adductor',
  machine_adductor: 'machine-adductor',
  'dips-bw': 'dips-bw',
  dips_bw: 'dips-bw',
  'dips-weighted': 'dips-weighted',
  dips_weighted: 'dips-weighted',
  'skull-crushers': 'skull-crushers',
  skull_crushers: 'skull-crushers',
  'cable-rope-overhead-tricep-extension': 'cable-rope-overhead-tricep-extension',
  cable_rope_overhead_tricep_extension: 'cable-rope-overhead-tricep-extension',
  'tricep-push-down': 'tricep-push-down',
  tricep_push_down: 'tricep-push-down',
  'close-grip-bench-press': 'close-grip-bench-press',
  close_grip_bench_press: 'close-grip-bench-press',
  'dumbbell-kickbacks': 'dumbbell-kickbacks',
  dumbbell_kickbacks: 'dumbbell-kickbacks',
  'overhead-tricep-extension': 'overhead-tricep-extension',
  overhead_tricep_extension: 'overhead-tricep-extension',
  'kettlebell-swings': 'kettlebell-swings',
  kettlebell_swings: 'kettlebell-swings',
  'cable-crunches': 'cable-crunches',
  cable_crunches: 'cable-crunches',
  'seated-crunch': 'seated-crunch',
  seated_crunch: 'seated-crunch',
  'russian-twist': 'russian-twist',
  russian_twist: 'russian-twist',
  'weighted-russian-twist': 'weighted-russian-twist',
  weighted_russian_twist: 'weighted-russian-twist',
};

export function normalizeExerciseKey(value?: string | null): string {
  if (!value) return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function hasExerciseMediaId(
  exerciseId?: string | null,
  exerciseName?: string | null
): ExerciseMediaId | null {
  const normId = (exerciseId ?? '').trim().toLowerCase();
  if (normId && EXACT_ID_TO_MEDIA_ID[normId]) {
    return EXACT_ID_TO_MEDIA_ID[normId];
  }

  const normName = normalizeExerciseKey(exerciseName);
  if (normName && EXACT_NAME_TO_MEDIA_ID[normName]) {
    return EXACT_NAME_TO_MEDIA_ID[normName];
  }
  return null;
}

export function formatCategoryTr(
  category?: string
): { short: string; full: string; isCompound: boolean } | null {
  const norm = (category ?? '').trim().toLowerCase();
  if (norm === 'compound') {
    return { short: 'Bileşik', full: 'Bileşik (Compound)', isCompound: true };
  }
  if (norm === 'isolation') {
    return { short: 'İzole', full: 'İzole (Isolation)', isCompound: false };
  }
  return null;
}

export function formatMuscleTr(slug: string): string {
  const key = slug.trim().toLowerCase();
  if (MUSCLE_TR_MAP[key]) return MUSCLE_TR_MAP[key];
  return slug
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatHeaderMuscleTr(
  primaryMuscles?: string[],
  fallbackGroup?: string | null
): string | null {
  const first = primaryMuscles?.[0]?.trim().toLowerCase();
  if (first && MUSCLE_SHORT_TR_MAP[first]) {
    return MUSCLE_SHORT_TR_MAP[first];
  }
  const fb = (fallbackGroup ?? '').trim();
  return fb || null;
}

export function formatMovementPatternTr(pattern?: string): string | null {
  if (!pattern) return null;
  const key = pattern.trim().toLowerCase();
  if (MOVEMENT_PATTERN_TR_MAP[key]) return MOVEMENT_PATTERN_TR_MAP[key];
  return pattern
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatEquipmentTr(equipment?: string[]): string[] {
  if (!Array.isArray(equipment) || equipment.length === 0) return [];
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const item of equipment) {
    const key = item.trim().toLowerCase();
    const label =
      EQUIPMENT_TR_MAP[key] ??
      item
        .replace(/[_-]+/g, ' ')
        .trim()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    if (label && !seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  }
  return labels;
}

export function formatLevelTr(level?: string): string | null {
  switch ((level ?? '').trim().toLowerCase()) {
    case 'beginner':
      return 'Başlangıç';
    case 'intermediate':
      return 'Orta';
    case 'advanced':
      return 'İleri';
    default:
      return null;
  }
}

export function formatFatigueTr(fatigue?: string): string | null {
  switch ((fatigue ?? '').trim().toLowerCase()) {
    case 'low':
      return 'Düşük';
    case 'medium':
      return 'Orta';
    case 'high':
      return 'Yüksek';
    default:
      return null;
  }
}

export function formatLoadModeTr(loadMode?: string, isBodyweight?: boolean): string {
  const norm = (loadMode ?? '').trim().toLowerCase();
  if (norm === 'bodyweight' || isBodyweight) return 'Vücut Ağırlığı';
  if (norm === 'bodyweight_plus_external') return 'Ağırlıklı Vücut';
  return 'Harici Ağırlık';
}

export function getExerciseFormTips(canonicalId?: string | null): string[] {
  const key = (canonicalId ?? '').trim().toLowerCase().replace(/_/g, '-');
  return key ? (FORM_TIPS_TR_MAP[key] ?? []) : [];
}
