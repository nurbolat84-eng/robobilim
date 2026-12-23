import type { Announcement, Assignment, Course, ProjectWork } from '../src/types/index.ts';
import { CURRICULUM_2026_ASSIGNMENTS } from './curriculumAssignments.ts';

export const SEED_COURSES: Course[] = [
  {
    id: 'course-lego-56',
    title: 'LEGO Spike Prime: Алғашқы робот және блоктық бағдарламалау',
    gradeLevel: '5-6 сынып',
    gradeCategory: 'grade_5_6',
    platform: 'lego',
    platformName: 'LEGO Spike Prime / Scratch',
    difficulty: 'Бастапқы',
    totalLessons: 3,
    durationHours: 18,
    iconType: 'lego',
    createdByName: 'RoboBilim Бағдарламасы',
    description: '5-6 сынып оқушыларына арналған робототехникаға кіріспе курсы. Смарт-хаб, үлкен және орта моторы, ультрадыбыстық қашықтық датчигімен жұмыс және блоктық алгоритмдер.',
    learningOutcomes: [
      'Роботтың негізгі механикалық түйіндерін (тісті дөңгелектер, рычагтар) құрастыру',
      'Блоктық программалау ортасында циклдар мен шартты операторларды қолдану',
      'Ультрадыбыс және түс датчиктері арқылы роботтың автономды қозғалысын басқару'
    ],
    prerequisites: 'Арнайы білім қажет емес. Логикалық ойлау және шығармашылық қызығушылық жеткілікті.',
    modules: [
      {
        id: 'mod-lego-1',
        title: '1-модуль: Робот анатомиясы және Hub мүмкіндіктері',
        lessons: [
          {
            id: 'les-l1-1',
            title: 'LEGO Spike Prime Hub құрылымы және 5x5 матрицалық экран',
            durationMinutes: 45,
            theory: 'LEGO Spike Prime Hub — роботтың миы. Онда 6 әмбебап порт (A-F), 6-осьтік гироскоп, динамик, қайта зарядталатын батарея және 5x5 жарықдиодты матрица бар. Бұл сабақта біз матрицада пиктограммалар мен сандарды көрсетуді және дыбыстық сигналдар беруді үйренеміз.',
            sampleCode: {
              language: 'blockly',
              code: `// Блоктық бағдарлама алгоритмі:
1. [Бағдарлама басталғанда]
2. [5x5 матрицасында "Күлімдеген смайлик" көрсету]
3. [1 секунд күту]
4. [Биік нота "C5" дыбысын 0.5 секунд ойнату]
5. [Экранды тазалау]`,
              explanation: 'Бұл блоктар реті хаб қосылған кезде оқушыға жүйенің дайын екенін білдіретін сәлемдесу алгоритмі.'
            },
            quiz: [
              {
                id: 'q-l1-1',
                question: 'LEGO Spike Prime Hub-та барлығы қанша кіріс/шығыс порты бар?',
                options: ['4 порт', '6 порт', '8 порт', '2 порт'],
                correctIndex: 1,
                explanation: 'Spike Prime хабында A-дан F-ке дейінгі 6 әмбебап смарт-порт бар.'
              }
            ]
          },
          {
            id: 'les-l1-2',
            title: 'Моторларды синхронды басқару: Екі доңғалақты база',
            durationMinutes: 50,
            theory: 'Роботтың түзу сызық бойымен қозғалуы үшін екі қозғалтқыштың бірдей айналу жылдамдығын қамтамасыз ету маңызды. Ол үшін "Қозғалыс блогы" арқылы A және B порттарын біріктіріп, қашықтықты сантиметр немесе айналым санымен өлшейміз.',
            sampleCode: {
              language: 'blockly',
              code: `1. [Қозғалыс моторларын A + B деп орнату]
2. [Жылдамдықты 50%-ға қою]
3. [Алға қарай 30 см қозғалу]
4. [Оңға қарай 90 градусқа бұрылу]
5. [Қозғалысты тоқтату]`,
              explanation: 'Синхрондалған қозғалыс блогы екі мотордың тактісін бірге ұстайды.'
            },
            quiz: [
              {
                id: 'q-l1-2',
                question: 'Робот 90 градусқа оңға бұрылу үшін моторлар қалай жұмыс істеуі керек?',
                options: [
                  'Екі мотор да алға максималды жылдамдықпен айналады',
                  'Сол жақ мотор алға, ал оң жақ мотор тоқтайды немесе артқа айналады',
                  'Екі мотор да артқа айналады',
                  'Тек хабтағы динамик ойнайды'
                ],
                correctIndex: 1,
                explanation: 'Дифференциалды бұрылу кезінде сол жақ доңғалақ алға жылжып, оң жақ доңғалақ тоқтаса немесе кері айналса, робот оңға бұрылады.'
              }
            ]
          }
        ]
      },
      {
        id: 'mod-lego-2',
        title: '2-модуль: Ультрадыбыстық және түс датчиктері',
        lessons: [
          {
            id: 'les-l2-1',
            title: 'Ультрадыбыс датчигі: Кедергіні 20 см қашықтықта тану',
            durationMinutes: 55,
            theory: 'Ультрадыбыстық қашықтық датчигі адам құлағы естімейтін жоғары жиілікті дыбыс толқынын жібереді және оның кедергіден шағылысып қайту уақыты бойынша қашықтықты есептейді. Оның жұмыс істеу принципі жарғанаттардың эхолокациясына ұқсас.',
            sampleCode: {
              language: 'blockly',
              code: `1. [Шексіз қайталау циклі]
2.   [Егер <Қашықтық датчигі < 20 см> болса:]
3.     [Моторларды тоқтату]
4.     [Ескерту дыбысын шығару]
5.     [Оңға 90 градус бұрылу]
6.   [Әйтпесе:]
7.     [Түзу алға 40% жылдамдықпен қозғалу]`,
              explanation: 'Автономды кедергілерден айналып өтетін машина алгоритмі.'
            },
            quiz: [
              {
                id: 'q-l2-1',
                question: 'Ультрадыбыс датчигі қашықтықты қалай есептейді?',
                options: [
                  'Жарықтың шағылысу деңгейін өлшеу арқылы',
                  'Дыбыс толқынының кедергіге барып қайту уақытын есептеу арқылы',
                  'Температураның өзгеруін өлшеу арқылы',
                  'Тек жанасу күшін өлшеу арқылы'
                ],
                correctIndex: 1,
                explanation: 'Датчик ультрадыбыс импульсінің таралу уақытын өлшеп, t = 2s/v формуласымен қашықтықты шығарады.'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'course-arduino-78',
    title: 'Arduino Uno: Схемотехника және C++ негіздері',
    gradeLevel: '7-8 сынып',
    gradeCategory: 'grade_7_8',
    platform: 'arduino',
    platformName: 'Arduino Uno / C++',
    difficulty: 'Орташа',
    totalLessons: 2,
    durationHours: 24,
    iconType: 'arduino',
    createdByName: 'RoboBilim Бағдарламасы',
    description: '7-8 сыныпқа арналған қолданбалы робототехника және электроника курсы. Макеттік тақтада (breadboard) сұлбалар құру, жарықдиодтары, потенциометр, HC-SR04 және сервоқозғалтқыштарды C++ тілінде басқару.',
    learningOutcomes: [
      'Электрондық сұлбаларды оқу және Ом заңына сай резисторларды есептеу',
      'Arduino IDE ортасында C++ тілінде құрылымдық бағдарлама жазу (setup, loop, функциялар)',
      'ШИМ (PWM) сигналдарымен моторлар мен сервожетекті дәл бұрышқа бұру'
    ],
    prerequisites: 'Физика пәнінен электр тогы мен кернеу туралы бастапқы түсінік, компьютермен сенімді жұмыс істеу.',
    modules: [
      {
        id: 'mod-ard-1',
        title: '1-модуль: Микроконтроллер архитектурасы және Цифрлық пиндер',
        lessons: [
          {
            id: 'les-ard1-1',
            title: 'Arduino Uno тақтасы және Жарықдиодты жыпылықтату (Blink)',
            durationMinutes: 45,
            theory: 'Arduino Uno — ATmega328P чипіне негізделген микроконтроллер тақтасы. Онда 14 цифрлық кіріс/шығыс пині (оның 6-ы ШИМ) және 6 аналогтық кіріс (A0-A5) бар. Жарықдиодты қосқан кезде міндетті түрде 220 Ом резистор қолданылуы керек.',
            hardwareGuide: {
              components: ['Arduino Uno', 'Жарықдиод (LED 5mm)', '220 Ом резистор', 'Макеттік тақта (Breadboard)', 'Сымдар'],
              connections: [
                { pinFrom: 'Arduino Pin 13', pinTo: 'Резистор 220 Ом (бір ұшы)', description: 'Басқару сигналы' },
                { pinFrom: 'Резистор 220 Ом (екінші ұшы)', pinTo: 'LED аноды (ұзын аяғы)', description: 'Ток шектеу' },
                { pinFrom: 'LED катоды (қысқа аяғы)', pinTo: 'Arduino GND', description: 'Жалпы жерге тұйықтау' }
              ]
            },
            sampleCode: {
              language: 'cpp',
              code: `const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, HIGH);
  delay(1000);
  digitalWrite(ledPin, LOW);
  delay(1000);
}`,
              explanation: 'setup() функциясы тақта қосылғанда бір рет орындалады, ал loop() үзіліссіз қайталанып тұрады.'
            },
            quiz: [
              {
                id: 'q-ard1-1',
                question: 'Жарықдиодты Arduino пиніне қосқанда неге 220 Ом резистор қажет?',
                options: [
                  'Жарықтың түсін өзгерту үшін',
                  'Ток күшін шектеп, жарықдиод пен микроконтроллерді күйіп кетуден қорғау үшін',
                  'Arduino салмағын арттыру үшін',
                  'Компьютерге Bluetooth арқылы қосылу үшін'
                ],
                correctIndex: 1,
                explanation: '220 Ом резистор токты ~20мА қауіпсіз деңгейде шектейді.'
              }
            ]
          },
          {
            id: 'les-ard1-2',
            title: 'SG90 Сервомотор: Бұрышты 0-ден 180 градусқа дәл басқару',
            durationMinutes: 50,
            theory: 'Сервоқозғалтқыш — берілген бұрышты дәл сақтай алатын жетек. Сервомотор 3 сыммен қосылады: Қызыл (+5V), Қоңыр/Қара (GND), Сарғыш/Ақ (ШИМ сигнал).',
            hardwareGuide: {
              components: ['Arduino Uno', 'SG90 Сервоқозғалтқыш', 'Байланыстырушы сымдар'],
              connections: [
                { pinFrom: 'Серво Қызыл сым', pinTo: 'Arduino 5V', description: 'Қоректендіру кернеуі' },
                { pinFrom: 'Серво Қоңыр сым', pinTo: 'Arduino GND', description: 'Жерге тұйықтау' },
                { pinFrom: 'Серво Сарғыш сым', pinTo: 'Arduino Pin 9 (~PWM)', description: 'Басқару импульсі' }
              ]
            },
            sampleCode: {
              language: 'cpp',
              code: `#include <Servo.h>

Servo myServo;

void setup() {
  myServo.attach(9);
}

void loop() {
  myServo.write(0);
  delay(1000);
  myServo.write(90);
  delay(1000);
  myServo.write(180);
  delay(1000);
}`,
              explanation: 'Servo.h кітапханасы импульстік ендік модуляциясы (PWM) арқылы градуспен бұруға мүмкіндік береді.'
            },
            quiz: [
              {
                id: 'q-ard1-2',
                question: 'SG90 стандартты сервомоторы қандай бұрыш аралығында айнала алады?',
                options: ['0-ден 360 градусқа дейін', '0-ден 180 градусқа дейін', 'Тек 90 градусқа', 'Шексіз айналады'],
                correctIndex: 1,
                explanation: 'SG90 үлгісіндегі стандартты сервомоторлар 0-ден 180 градусқа дейінгі диапазонға есептелген.'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'course-linefollower-78',
    title: 'Сызық қуғыш робот (Line Follower) жасау және баптау',
    gradeLevel: '7-8 сынып',
    gradeCategory: 'grade_7_8',
    platform: 'arduino',
    platformName: 'Arduino + L298N + IR Sensors',
    difficulty: 'Орташа',
    totalLessons: 1,
    durationHours: 20,
    iconType: 'robot',
    createdByName: 'RoboBilim Бағдарламасы',
    description: 'Оқушылар арасындағы робототехника жарыстарының классикалық бағыты. Екі оптикалық инфрақұзыл сенсор (TCRT5000), L298N мотор драйвері және басқару алгоритмі.',
    learningOutcomes: [
      'L298N драйвері арқылы 2 тұрақты ток қозғалтқышының бағыты мен жылдамдығын реттеу',
      'Инфрақұзыл сызық сенсорларын ақ және қара түстерге калибрлеу',
      'Траекториядан шығып кетпей жылдам қозғалу алгоритмін құру'
    ],
    prerequisites: 'Arduino негіздері курсын аяқтаған немесе C++ тілінің қарапайым операторларын білу.',
    modules: [
      {
        id: 'mod-lf-1',
        title: '1-модуль: Детекторлар және Драйвер логикасы',
        lessons: [
          {
            id: 'les-lf1-1',
            title: 'L298N қос H-көпір драйверімен моторларды басқару',
            durationMinutes: 60,
            theory: 'Arduino микроконтроллерінің пині 40мА-дан артық ток бере алмайды, ал DC қозғалтқыштар 500-1000мА ток қажет етеді. Сондықтан L298N сияқты күштік драйвер орнатылады.',
            sampleCode: {
              language: 'cpp',
              code: `const int IN1 = 5;
const int IN2 = 6;
const int IN3 = 9;
const int IN4 = 10;

void setup() {
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);
}

void forward() {
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);
}

void loop() {
  forward();
}`,
              explanation: 'IN1=HIGH және IN2=LOW комбинациясы моторды алға айналдырады.'
            },
            quiz: [
              {
                id: 'q-lf1-1',
                question: 'Моторларды неліктен Arduino пиніне тікелей қосуға болмайды?',
                options: [
                  'Мотордың түсі тақтамен үйлеспейді',
                  'Моторлар тым көп ток тұтынады және Arduino чипі күйіп кетуі мүмкін',
                  'Arduino тек радиосигналдарды ғана жібере алады',
                  'Кодта қате шықпауы үшін'
                ],
                correctIndex: 1,
                explanation: 'Қозғалтқыштар жүздеген миллиампер ток тартады, ал Arduino пині ең көбі 40 мА токқа есептелген.'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'course-raspberry-911',
    title: 'Raspberry Pi & Python: Автономды мобильді роботтар',
    gradeLevel: '9-11 сынып',
    gradeCategory: 'grade_9_11',
    platform: 'raspberry',
    platformName: 'Raspberry Pi 4 / Python 3',
    difficulty: 'Күрделі',
    totalLessons: 1,
    durationHours: 32,
    iconType: 'chip',
    createdByName: 'RoboBilim Бағдарламасы',
    description: '9-11 сынып оқушыларына арналған заманауи бірплаталы компьютерлер мен Linux/Python жүйесі. GPIO пиндерімен жұмыс және веб-басқару.',
    learningOutcomes: [
      'Raspberry Pi OS (Linux) терминалында командалармен жұмыс істеу',
      'Python gpiozero кітапханасы арқылы робот сенсорларын өңдеу',
      'Wi-Fi арқылы қашықтан басқару интерфейсін құру'
    ],
    prerequisites: 'Python тілінің негізгі синтаксисі және алгоритмдеу туралы бастапқы түсінік.',
    modules: [
      {
        id: 'mod-pi-1',
        title: '1-модуль: Linux және gpiozero кітапханасы',
        lessons: [
          {
            id: 'les-pi1-1',
            title: 'Raspberry Pi 40-пин интерфейсі және Python gpiozero',
            durationMinutes: 60,
            theory: 'Raspberry Pi — толыққанды шағын дербес компьютер. Python тіліндегі gpiozero кітапханасы моторлар мен сенсорларды қауіпсіз басқаруға мүмкіндік береді.',
            sampleCode: {
              language: 'python',
              code: `from gpiozero import Robot, DistanceSensor
from time import sleep

bot = Robot(left=(17, 18), right=(22, 23))
sensor = DistanceSensor(echo=24, trigger=25)

while True:
    dist_cm = sensor.distance * 100
    if dist_cm < 25.0:
        bot.stop()
        bot.right(0.5)
        sleep(0.4)
    else:
        bot.forward(0.6)
    sleep(0.1)`,
              explanation: 'gpiozero модульдері күрделі сигналдарды автоматты басқарады.'
            },
            quiz: [
              {
                id: 'q-pi1-1',
                question: 'Raspberry Pi-дің Arduino-дан басты айырмашылығы қандай?',
                options: [
                  'Raspberry Pi — операциялық жүйесі (ОЖ) бар микрокомпьютер, ал Arduino — микроконтроллер',
                  'Arduino тек ағылшын тілінде жұмыс істейді',
                  'Raspberry Pi-де сымдар мүлдем болмайды',
                  'Олардың арасында ешқандай айырмашылық жоқ'
                ],
                correctIndex: 0,
                explanation: 'Raspberry Pi Linux ОЖ-де жұмыс істейтін дербес микрокомпьютер.'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'course-opencv-911',
    title: 'Компьютерлік көру (OpenCV) және ЖИ сұрыптаушы робот',
    gradeLevel: '9-11 сынып',
    gradeCategory: 'grade_9_11',
    platform: 'python',
    platformName: 'Python / OpenCV / Camera',
    difficulty: 'Күрделі',
    totalLessons: 1,
    durationHours: 28,
    iconType: 'code',
    createdByName: 'RoboBilim Бағдарламасы',
    description: 'Жоғары сыныптар мен WRO Future Innovators бағытына арналған курс. Камера ағынынан түстер мен пішіндерді танып, робот-манипуляторға команда беру.',
    learningOutcomes: [
      'RGB және HSV түс кеңістіктерінің айырмашылығын түсіну',
      'Контурларды табу және заттың координаталарын анықтау',
      'Заттарды түсіне қарай сұрыптайтын роботты бағдарламалау'
    ],
    prerequisites: 'Python тілінде тізімдер және функциялармен жұмыс істей алу.',
    modules: [
      {
        id: 'mod-cv-1',
        title: '1-модуль: Камера кескінін өңдеу және Түсті маска',
        lessons: [
          {
            id: 'les-cv1-1',
            title: 'HSV түс диапазоны арқылы нысандарды бақылау',
            durationMinutes: 65,
            theory: 'RGB моделі жарықтың түсуіне өте сезімтал. HSV кеңістігі реңкті (Hue) жарықтықтан бөліп, заттың түсін дәл табуға мүмкіндік береді.',
            sampleCode: {
              language: 'python',
              code: `import cv2
import numpy as np

cap = cv2.VideoCapture(0)
while True:
    ret, frame = cap.read()
    if not ret: break
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, np.array([100, 150, 50]), np.array([130, 255, 255]))
    contours, _ = cv2.findContours(mask, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    for c in contours:
        if cv2.contourArea(c) > 500:
            x, y, w, h = cv2.boundingRect(c)
            cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
    cv2.imshow('Robot Vision', frame)
    if cv2.waitKey(1) & 0xFF == ord('q'): break`,
              explanation: 'Бұл скрипт көк түсті нысанды тауып, жасыл рамкамен қоршайды.'
            },
            quiz: [
              {
                id: 'q-cv1-1',
                question: 'Неліктен компьютерлік көруде көбінесе RGB орнына HSV моделі таңдалады?',
                options: [
                  'Өйткені HSV тек қара және ақ түстерді көрсетеді',
                  'Өйткені HSV реңкті (Hue) жарықтықтан (Value) бөліп, жарық өзгерісіне тұрақты етеді',
                  'HSV коды файл көлемін үлкейтеді',
                  'Себебі бұл ескі стандарт'
                ],
                correctIndex: 1,
                explanation: 'HSV жарық құбылуына төзімді болғандықтан, тану дәлдігі жоғары.'
              }
            ]
          }
        ]
      }
    ]
  }
];

export const SEED_PROJECTS: ProjectWork[] = [
  {
    id: 'proj-smart-greenhouse',
    title: 'Ақылды ауыл шаруашылығы: Автоматтандырылған жылыжай кешені',
    authorName: 'Алинұр Берікұлы & Айша Сейіт',
    authorGrade: '8 "А" сынып, Астана қ. НЗМ',
    gradeCategory: 'grade_7_8',
    platform: 'arduino',
    platformName: 'Arduino Uno / C++',
    category: 'Автоматтандыру',
    summary: 'Топырақ ылғалдылығы мен ауа температурасын бақылап, өсімдіктерді мөлшерлеп суаратын автономды IoT жүйесі.',
    problemStatement: 'Қуаңшылық өңірлерде су ресурстарын үнемдеу және жылыжай микроклиматын тұрақты ұстау өзекті.',
    hypothesis: 'Датчиктер арқылы автоматты суару су шығынын 35%-ға азайтады.',
    objectives: [
      'Топырақ ылғалдылық датчигі мен DHT11 сенсорын қосу',
      'I2C 16x2 дисплейінде көрсеткіштерді шығару',
      'Реле арқылы су помпасын автоматты басқару'
    ],
    components: [
      { name: 'Arduino Uno R3', quantity: '1 дана', purpose: 'Орталық басқару тақтасы' },
      { name: 'Capacitive Soil Moisture', quantity: '2 дана', purpose: 'Топырақ ылғалдылығын өлшеу' },
      { name: 'DHT11 датчигі', quantity: '1 дана', purpose: 'Ауа температурасы' },
      { name: '5V Реле модулі', quantity: '1 дана', purpose: 'Су помпасын қосу' }
    ],
    circuitDescription: 'A0 — топырақ датчигі, D2 — DHT11, A4/A5 — I2C LCD, D7 — Реле модулі.',
    codeSnippet: `#include <DHT.h>
#define RELAY_PUMP 7
#define SOIL_PIN A0
void loop() {
  int soilVal = analogRead(SOIL_PIN);
  if (soilVal > 600) {
    digitalWrite(RELAY_PUMP, LOW);
    delay(3000);
    digitalWrite(RELAY_PUMP, HIGH);
  }
}`,
    codeLanguage: 'cpp',
    resultsSummary: 'Суарылу 100% автоматтандырылды, тәуліктік температура 23°C деңгейінде сақталды.',
    tags: ['Arduino', 'IoT', 'Экология'],
    likes: 42,
    status: 'approved',
    gradeScore: 98,
    teacherFeedback: 'Тамаша ғылыми негіздеме және таза код!'
  },
  {
    id: 'proj-lego-rescue',
    title: 'Құтқарушы робот: Кедергілерді айналып өту және дабыл',
    authorName: 'Дәулет Жұмабай',
    authorGrade: '6 "Б" сынып, Алматы қ. №178 лицей',
    gradeCategory: 'grade_5_6',
    platform: 'lego',
    platformName: 'LEGO Spike Prime',
    category: 'Мобильді роботтар',
    summary: 'Жабық бөлмелердегі қауіпсіз жолды анықтайтын екі доңғалақты автономды барлаушы робот.',
    problemStatement: 'Апаттық аймақтарға алдын ала шағын робот жіберу адам қауіпсіздігін қамтамасыз етеді.',
    hypothesis: 'Ультрадыбыстық датчик пен гироскоп көмегімен робот бөгеттерден дәл айналып өтеді.',
    objectives: [
      'Шынжыр табанды қорғаныс корпусын құрастыру',
      'Ультрадыбыс датчигін 18 см қашықтыққа баптау',
      'Бөгет табылғанда дабыл беру'
    ],
    components: [
      { name: 'LEGO Spike Prime Hub', quantity: '1 дана', purpose: 'Басқару блогы' },
      { name: 'Medium Angular Motor', quantity: '2 дана', purpose: 'Доңғалақ жетегі' },
      { name: 'Ultrasonic Distance Sensor', quantity: '1 дана', purpose: 'Қашықтық өлшеу' }
    ],
    circuitDescription: 'A және B порттары — моторлар, D порты — ультрадыбыс датчигі.',
    codeSnippet: `1. Шексіз қайталау:
2.   Егер [Қашықтық (D) < 18 см] болса:
3.     Тоқтату -> Дыбыстық дабыл -> Оңға 90° бұрылу
4.   Әйтпесе:
5.     Алға 40% жылдамдықпен қозғалу`,
    codeLanguage: 'blockly',
    resultsSummary: 'Лабиринттен 45 секунд ішінде соғылмай сәтті өтті.',
    tags: ['LEGO Spike', 'Алгоритм'],
    likes: 38,
    status: 'approved',
    gradeScore: 95,
    teacherFeedback: 'Алгоритм логикасы өте түсінікті жазылған.'
  },
  {
    id: 'proj-ai-waste-sorting',
    title: 'ЖИ және Компьютерлік көру арқылы қоқыс сұрыптаушы робот',
    authorName: 'Санжар Мұратов & Нұрай Қасым',
    authorGrade: '10 "Ә" сынып, Шымкент қ. "БИЛ"',
    gradeCategory: 'grade_9_11',
    platform: 'raspberry',
    platformName: 'Raspberry Pi 4 / Python / OpenCV',
    category: 'ЖИ және Көру',
    summary: 'Конвейердегі пластик және металл қалдықтарын камерамен танып, робот-қолмен сұрыптайтын жүйе.',
    problemStatement: 'Қалдықтарды қолмен сұрыптау қауіпті әрі баяу.',
    hypothesis: 'OpenCV түс сегментациясы заттарды 94%+ дәлдікпен анықтайды.',
    objectives: [
      'Raspberry Pi 4-ке камера мен манипулятор қосу',
      'HSV фильтрациясымен контурларды табу',
      'PCA9685 арқылы сервомоторларды басқару'
    ],
    components: [
      { name: 'Raspberry Pi 4 (4GB)', quantity: '1 дана', purpose: 'Кескінді өңдеу' },
      { name: '4-DOF Манипулятор', quantity: '1 дана', purpose: 'Қалдықтарды тасу' },
      { name: 'PCA9685 драйвері', quantity: '1 дана', purpose: 'Серво басқару' }
    ],
    circuitDescription: 'I2C (SDA pin 3, SCL pin 5) — PCA9685 драйверіне қосылады.',
    codeSnippet: `import cv2
import numpy as np
mask = cv2.inRange(hsv, np.array([20, 100, 100]), np.array([30, 255, 255]))`,
    codeLanguage: 'python',
    resultsSummary: '50 сынақтың 47-сінде сұрыптау дәл орындалды (94%).',
    tags: ['Raspberry Pi', 'OpenCV', 'ЖИ'],
    likes: 56,
    status: 'approved',
    gradeScore: 100,
    teacherFeedback: 'Республикалық сайысқа лайықты деңгей!'
  }
];

export const SEED_ASSIGNMENTS: Assignment[] = [
  ...CURRICULUM_2026_ASSIGNMENTS,
  {
    id: 'asg-ev3-move-steering',
    title: 'EV3 #1: Move Steering — Шаршы траектория (40 см)',
    description: 'LEGO Mindstorms EV3 екі үлкен моторын (B+C) пайдаланып, қабырғасы 40 см болатын шаршы бойымен қозғалатын бағдарлама құрастырыңыз. Дөңгелек диаметрі d = 56 мм болғандағы айналым санын есептеп, Loop (4 рет) блогын қолданыңыз.',
    gradeCategory: 'grade_7_8',
    platformName: 'LEGO Mindstorms EV3',
    ev3Ports: 'B + C: Үлкен моторлар (Large Motors)',
    steps: [
      'Дөңгелек шеңберін есептеңіз: C = π × 5.6 см ≈ 17.6 см.',
      '40 см жүру үшін қажет айналым санын табыңыз: 40 / 17.6 ≈ 2.27 rotations.',
      'Loop (Count = 4) ішінде Move Steering (On for Rotations = 2.27, Speed = 40%) блогын орнатыңыз.',
      'Әр бұрылыста 90° бұрылып, Sound блогымен қысқа дыбыс беріңіз.'
    ],
    questions: [
      {
        id: 'q-ev3-ms-1',
        question: 'EV3 стандартты дөңгелегінің диаметрі 56 мм. 40 см түзу жүру үшін мотор шамамен неше айналым (rotations) жасауы керек?',
        options: ['1.0 айналым', '2.27 айналым', '4.5 айналым', '0.7 айналым'],
        correctIndex: 1,
        explanation: 'Шеңбер ұзындығы C = 3.14 × 5.6 ≈ 17.6 см, сондықтан 40 / 17.6 ≈ 2.27 айналым.'
      },
      {
        id: 'q-ev3-ms-2',
        question: 'EV3-те екі доңғалақты синхронды түрде бірге басқарып, бұрылыс беру үшін қай блок қолданылады?',
        options: ['Medium Motor', 'Move Steering', 'Brick Status Light', 'Wait Time'],
        correctIndex: 1,
        explanation: 'Move Steering блогы B+C моторларын синхрондап, Steering мәні (-100..+100) арқылы бағытты реттейді.'
      }
    ],
    dueDate: '2026-12-26',
    maxPoints: 100,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-16T09:00:00.000Z'
  },
  {
    id: 'asg-ev3-ultrasonic-stop',
    title: 'EV3 #2: Ультрадыбыстық датчик — Кедергіден 20 см қашықтықта бұрылу',
    description: 'Port 4-ке жалғанған EV3 Ultrasonic Sensor арқылы алдағы кедергіні 20 см қашықтықта анықтап, роботты тоқтатып, қызыл индикатор жағып, оңға 90° бұрылып жолын жалғастыратын алгоритм жасаңыз.',
    gradeCategory: 'grade_7_8',
    platformName: 'LEGO Mindstorms EV3',
    ev3Ports: 'Port 4: Ultrasonic Sensor · B + C: Үлкен моторлар',
    steps: [
      'EV3 Ultrasonic Sensor-ды 4-портқа қосып, Compare Distance (cm) режимін таңдаңыз.',
      'Loop ішінде Switch (Ultrasonic < 20 cm) шартын орнатыңыз.',
      'Шарт орындалса: Move Steering (Off) → Status Light (Red) → Sound (Beep) → 0.5 с артқа → оңға 90° бұрылу.',
      'Шарт орындалмаса: Move Steering (On, Speed = 35%, Steering = 0) → Status Light (Green).'
    ],
    questions: [
      {
        id: 'q-ev3-us-1',
        question: 'EV3 бағдарламалау ортасында (EV3-G) ультрадыбыстық датчик әдепкі бойынша қай портқа қосылады?',
        options: ['Port 1', 'Port 2', 'Port 3', 'Port 4'],
        correctIndex: 3,
        explanation: 'Стандартты EV3 базалық моделінде: 1-Touch, 2-Gyro, 3-Color, 4-Ultrasonic.'
      },
      {
        id: 'q-ev3-us-2',
        question: 'Робот кедергіге 20 см-ден жақындағанда қауіпсіз әрекет реті қандай болуы керек?',
        options: [
          'Жылдамдықты 100%-ға арттыру',
          'Моторларды тоқтатып, белгі беріп, артқа шегініп бұрылу',
          'Датчикті өшіріп алға жүре беру',
          'Тек EV3 экранын тазалау'
        ],
        correctIndex: 1,
        explanation: 'Тоқтау → ескерту → бұрылу логикасы роботтың соғылуын болдырмайды.'
      }
    ],
    dueDate: '2026-12-28',
    maxPoints: 100,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-16T10:00:00.000Z'
  },
  {
    id: 'asg-ev3-color-line',
    title: 'EV3 #3: Түс датчигі — Қара сызық бойымен жүру (Line Follower)',
    description: 'Port 3-ке қосылған Color Sensor-ды Reflected Light Intensity режимінде калибрлеп, шекті мәнді (Threshold) есептеңіз. Қара сызықтың шетімен үздіксіз қозғалатын робот алгоритмін сипаттап, кодын жіберіңіз.',
    gradeCategory: 'grade_7_8',
    platformName: 'LEGO Mindstorms EV3',
    ev3Ports: 'Port 3: Color Sensor (Reflected Light) · B + C: Үлкен моторлар',
    steps: [
      'Port View арқылы ақ беттегі мәнді (мыс. 66%) және қара сызықтағы мәнді (мыс. 12%) өлшеңіз.',
      'Шекті мәнді есептеңіз: Threshold = (Ақ + Қара) / 2 = (66 + 12) / 2 = 39%.',
      'Loop ішінде Switch (Color Sensor Reflected Light < 39) блогын қойыңыз.',
      'Егер қараға кірсе (True): оңға бұрылу (Steering +25), аққа шықса (False): солға бұрылу (Steering -25).'
    ],
    questions: [
      {
        id: 'q-ev3-cl-1',
        question: 'Ақ бетте 70%, ал қара сызықта 10% шағылысу мәні алынса, шекті мән (Threshold) нешеге тең?',
        options: ['30%', '40%', '60%', '80%'],
        correctIndex: 1,
        explanation: 'Шекті мән екі көрсеткіштің орташа арифметикасы: (70 + 10) / 2 = 40%.'
      },
      {
        id: 'q-ev3-cl-2',
        question: 'Қара сызық қуғыш роботта EV3 Color Sensor қай режимде жұмыс істейді?',
        options: ['Ambient Light Intensity', 'Reflected Light Intensity', 'Color Index ғана', 'Brick Buttons'],
        correctIndex: 1,
        explanation: 'Reflected Light Intensity (шағылысқан жарық) режимі беткі түстің ақ-қара шекарасын дәл өлшейді.'
      }
    ],
    dueDate: '2026-12-30',
    maxPoints: 100,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-16T11:00:00.000Z'
  },
  {
    id: 'asg-ev3-gyro-turn',
    title: 'EV3 #4: Гироскоп датчигі — Дәл 90° және 180° бұрылу',
    description: 'Port 2-дегі Gyro Sensor-ды нөлдеу (Reset) арқылы беткі үйкеліске тәуелсіз дәл 90° бұрылатын My Block немесе цикл алгоритмін жасаңыз. EV3 экранында ағымдағы бұрыш мәнін шығарыңыз.',
    gradeCategory: 'grade_7_8',
    platformName: 'LEGO Mindstorms EV3',
    ev3Ports: 'Port 2: Gyro Sensor · B + C: Үлкен моторлар · EV3 Display',
    steps: [
      'Бағдарлама басында роботты қозғалтпай Gyro Reset блогын орындаңыз.',
      'Move Tank (B = +20%, C = -20%) арқылы орнында бұрылуды бастаңыз.',
      'Wait → Gyro Sensor → Compare Angle ≥ 86° (инерцияны ескеру үшін 3–4° ерте тоқтату).',
      'Моторларды Brake режимінде тоқтатып, Display блогымен бұрыш мәнін көрсетіңіз.'
    ],
    questions: [
      {
        id: 'q-ev3-gy-1',
        question: 'EV3 Gyro Sensor-мен бұрылар алдында міндетті түрде қай әрекет орындалуы тиіс?',
        options: ['Мотор жылдамдығын 100% қою', 'Gyro Reset (бұрышты 0-ге түсіру)', 'Bluetooth өшіру', 'Color Sensor қосу'],
        correctIndex: 1,
        explanation: 'Reset арқылы бұрышты 0°-тан бастап санамаса, алдыңғы бұрылудың қателігі жиналып қалады.'
      },
      {
        id: 'q-ev3-gy-2',
        question: 'Неліктен 90° бұрылуда шартқа көбінесе 86°–88° қойылады?',
        options: [
          'Гироскоп тек 86°-қа дейін өлшейді',
          'Мотор инерциясына байланысты тоқтағанша тағы 2–4° айналып кетеді',
          'Батарея қуатын үнемдеу үшін',
          'EV3 экранына сыймауы мүмкін'
        ],
        correctIndex: 1,
        explanation: 'Инерцияны өтеу дәл 90° бұрылыс алуға көмектеседі.'
      }
    ],
    dueDate: '2027-01-03',
    maxPoints: 100,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-16T12:00:00.000Z'
  },
  {
    id: 'asg-ev3-touch-sorter',
    title: 'EV3 #5: Жанасу датчигі және орташа мотор — Автоматты қармауыш',
    description: 'Port 1-дегі Touch Sensor басылған сайын Port A-дағы орташа мотормен (Medium Motor) қармауышты ашып-жабатын және экранда басу санын санайтын айнымалылы (Variable) бағдарлама құрастырыңыз.',
    gradeCategory: 'grade_7_8',
    platformName: 'LEGO Mindstorms EV3',
    ev3Ports: 'Port 1: Touch Sensor · Port A: Medium Motor · Variable + Display',
    steps: [
      'Numeric типті «count» айнымалысын құрып, бастапқы мәнін 0-ге теңестіріңіз.',
      'Wait → Touch Sensor → State: Bumped (басылып жіберілгенін күту).',
      'count мәнін 1-ге арттырып, Display блогымен экранға шығарыңыз.',
      'Егер count жұп сан болса — қармауышты ашу (-90°), тақ болса — жабу (+90°).'
    ],
    questions: [
      {
        id: 'q-ev3-tc-1',
        question: 'EV3 Touch Sensor-дың «Bumped» күйі нені білдіреді?',
        options: [
          'Түйме мүлдем басылмаған',
          'Түйме басылып, қайта жіберілген (бір толық шерту)',
          'Түйме тек 10 секунд ұсталып тұрған',
          'Датчик ажыратылған'
        ],
        correctIndex: 1,
        explanation: 'Bumped — бір реттік толық басып-жіберу оқиғасын тіркейді, сондықтан бір басуда есептегіш қайталанбайды.'
      },
      {
        id: 'q-ev3-tc-2',
        question: 'Басу санын (0, 1, 2, 3...) есте сақтап, экранда көрсету үшін EV3-те қай элемент қолданылады?',
        options: ['Constant (Тұрақты)', 'Variable (Айнымалы)', 'Sound Block', 'Gyro Sensor'],
        correctIndex: 1,
        explanation: 'Variable блогы бағдарлама барысында өзгеретін сандық мәндерді жазуға және оқуға арналған.'
      }
    ],
    dueDate: '2027-01-07',
    maxPoints: 100,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-16T13:00:00.000Z'
  },
  {
    id: 'asg-led-traffic',
    title: 'Бағдаршам моделі (Arduino Blink кеңейтілген)',
    description: 'Үш жарықдиодты (Қызыл, Сары, Жасыл) пайдаланып, нақты бағдаршам циклін жасаңыз. Қосылу сұлбасы мен C++ кодын жіберіңіз.',
    gradeCategory: 'grade_7_8',
    platformName: 'Arduino Uno / C++',
    dueDate: '2026-12-28',
    maxPoints: 100,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-10T09:00:00.000Z'
  },
  {
    id: 'asg-lego-square',
    title: 'Шаршы бойымен қозғалу алгоритмі',
    description: 'LEGO Spike Prime хабында цикл (repeat 4) арқылы роботты 40 см қабырғалы шаршы бойымен жүргізіп, әр бұрышта дыбыс шығаратын алгоритм құрыңыз.',
    gradeCategory: 'grade_5_6',
    platformName: 'LEGO Spike Prime',
    dueDate: '2026-12-30',
    maxPoints: 50,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-11T10:30:00.000Z'
  },
  {
    id: 'asg-opencv-color',
    title: 'HSV түс сүзгісімен нысан ауданын есептеу',
    description: 'Python OpenCV кітапханасымен кадрдағы қызыл немесе көк түсті нысанды тауып, ауданы 600 пикселден асқанда координатасын шығаратын скрипт жазыңыз.',
    gradeCategory: 'grade_9_11',
    platformName: 'Raspberry Pi / Python',
    dueDate: '2027-01-05',
    maxPoints: 100,
    createdById: 'system-seed',
    createdByName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-12T12:00:00.000Z'
  }
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-wro-prep',
    title: 'Қысқы робототехника олимпиадасына дайындық басталды',
    body: '5–11 сынып оқушылары жобалық жұмыстар бөлімі арқылы өз прототиптерін жүктеп, мұғалімнен кері байланыс ала алады. Үздік жобалар облыстық кезеңге ұсынылады.',
    gradeCategory: 'all',
    authorName: 'RoboBilim Мұғалімі',
    createdAt: '2026-12-15T08:00:00.000Z'
  }
];
