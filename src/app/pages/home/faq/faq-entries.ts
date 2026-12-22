import { FaqEntry } from '../../../models/interfaces';

/** Questions about IncuSync itself and the technology behind it, in the order they are shown. */
export const GENERAL_ENTRIES: FaqEntry[] = [
  {
    question: 'Which values do I enter?',
    answer:
      'The circles and crosses on the solid line: O is your right ear, X is your left. They show what you hear through headphones, called air conduction. Leave out the < and > signs, they show bone conduction. If your audiogram uses other symbols, check its legend for air conduction.',
  },
  {
    question: 'Who is IncuSync not for?',
    answer:
      'Children, and anyone whose hearing loss comes and goes, gets worse quickly, or differs between both ears without a known cause. The same goes if there is an unexplained gap between air and bone conduction, if sounds quickly feel too loud, or if your tinnitus grows with the volume. Please see an ENT doctor or audiologist first. Sudden hearing loss needs a doctor right away.',
  },
  {
    question: 'Does it replace a hearing aid?',
    answer:
      'No. A hearing aid is fitted to your ears by a professional and usually boosts quiet sounds more than loud ones. IncuSync only changes the sound of your PC and boosts quiet and loud sounds alike.',
  },
  {
    question: 'How is the boost calculated?',
    answer:
      'With NAL-R, a formula published in 1986 by the National Acoustic Laboratories in Australia. Each frequency gets about a third of your hearing loss as a boost, plus a share of your average at 500, 1000 and 2000 Hz and a fixed correction. IncuSync adds its own limits: never more than 20 dB, values above 60 dB HL count as 60, and 125 Hz is never boosted.',
  },
  {
    question: 'Does the pre-amp take away my bass?',
    answer:
      "No. It lowers everything by the same amount, so the boosted highs don't clip. The bass only seems quieter next to them. Turn up the volume until speech is as loud as before, but no further.",
  },
  {
    question: 'Is my audiogram stored or sent anywhere?',
    answer:
      'No. Everything is calculated in your browser. Once you reload the page, your values are gone.',
  },
];

/** Problems after the export and how to solve them step by step, in the order they are shown. */
export const TROUBLESHOOTING_ENTRIES: FaqEntry[] = [
  {
    question: 'My ears ring or everything sounds dull after listening',
    answer: 'Stop listening and give your ears a rest. That was too loud for them.',
    steps: [
      'Next time, start with a lower volume and a lower Adaptation setting.',
      "If it isn't gone by the next day or keeps coming back, see an ENT doctor.",
    ],
  },
  {
    question: "I don't hear any difference",
    answer: "Most of the time, Equalizer APO isn't using your file yet.",
    steps: [
      'Look into C:\\Program Files\\EqualizerAPO\\config\\. Your download has to be there as config.txt. If it is called config (1).txt, rename it.',
      'Open the Device Selector and check that your headphones are ticked. Restart your PC after any change.',
      'In the Windows sound settings, check that audio enhancements are turned on for your headphones. Equalizer APO needs them.',
      'Check that Windows plays through these headphones.',
      'Try another program. Some bypass Equalizer APO, for example with ASIO or WASAPI exclusive mode.',
    ],
  },
  {
    question: 'It sounds too bright or harsh',
    answer:
      'The highs are boosted the most, and after years of hearing less of them, they feel unfamiliar.',
    steps: [
      'Set Adaptation to 40 or 60 % and export again.',
      'Go up one step once it sounds normal to you.',
      'Turn off other equalizers, such as headset software, so nothing is boosted twice.',
    ],
  },
  {
    question: 'It crackles or distorts',
    answer: 'Something pushes the signal above 0 dB.',
    steps: [
      'In the Configuration Editor, start the analysis panel at config.txt. The maximum should stay below 0 dB.',
      "If it's higher, remove older pre-amps and equalizers from the file.",
      'Turn off other equalizers, such as headset software.',
    ],
  },
  {
    question: 'How do I get my old sound back?',
    answer:
      'Open config.txt in the Configuration Editor, switch off every entry with its power button and save. The change works right away. To remove Equalizer APO completely, uninstall it in the Windows settings.',
  },
];
