// The fields of the notice form: what to write, an example, and where the law asks for it.
// Checked against the official texts: "Act" is India's Digital Personal Data Protection Act, 2023;
// "Rule" is the Digital Personal Data Protection Rules, 2025 (Rule 3 lists what a notice needs).
// inLaw: false marks what our notice format needs but the law does not ask for in a notice.

export const NOTICE_FIELDS = [
  {
    name: 'companyName', label: 'Company name', placeholder: 'e.g. EventCo Pvt Ltd',
    help: 'The legal name of the company asking for consent. Filled in from your organisation details.',
    law: 'The notice must come from the company that decides how the data is used: Act s. 5(1)',
  },
  {
    name: 'domain', label: 'Website', placeholder: 'e.g. eventco.example',
    help: 'Where users give consent: only the domain, without https://. The agreement is valid for this website only. Filled in from App Config.',
    law: 'Ties the user\'s signature to your website. The direct links that Rule 3(c) asks for go in the withdraw and complain fields below',
  },
  {
    name: 'contact', label: 'Contact for data questions', placeholder: 'e.g. privacy@eventco.example',
    help: 'Who answers when users ask to see, correct or erase their data, or have a grievance. Your Data Protection Officer, if you have one.',
    law: 'Act s. 5(1)(ii) and 6(3), Rule 3(c)(ii)',
  },
  {
    name: 'language', label: 'Language', placeholder: 'e.g. en',
    help: 'Code of the language this notice is written in: en for English, hi for Hindi. Make one notice per language.',
    law: 'Users must be able to choose English or any of the 22 Eighth Schedule languages: Act s. 5(3)',
  },
  {
    name: 'purpose', label: 'Purpose', rows: 2, placeholder: 'e.g. To check your identity before you buy a ticket on EventCo',
    help: 'Why you need the data, and which product or service it is for. Be specific: "to improve our services" is too vague.',
    law: 'Act s. 5(1)(i), Rule 3(b)(ii)',
  },
  {
    name: 'dataItems', label: 'Data used', rows: 5, placeholder: 'e.g.\nFull name\nDate of birth\nPhoto of your face',
    help: 'Each piece of personal data you collect, one per line. List only what the purpose needs.',
    law: 'Act s. 5(1)(i) and 6(1), Rule 3(b)(i)',
  },
  {
    name: 'sharedWith', label: 'Shared with', rows: 4, placeholder: 'e.g.\nHypersign (checks your identity)\nAWS (stores the data)',
    help: 'Other companies that receive this data, and what they do with it, one per line. Don\'t list your own company. If there are none, write "Not shared with anyone".',
    inLaw: false, law: 'Users have the right to ask you for this list: Act s. 11(1)(b)',
  },
  {
    name: 'keptUntil', label: 'Kept until', rows: 2, placeholder: 'e.g. 30 days after the event, then deleted',
    help: 'When you delete the data: a period, or the event that ends it.',
    inLaw: false, law: 'You must erase data once the purpose is over or consent is withdrawn, unless a law makes you keep it: Act s. 8(7)',
  },
  {
    name: 'withdraw', label: 'How to withdraw consent', rows: 2, placeholder: 'e.g. Open https://eventco.example/privacy and choose "Withdraw consent"',
    help: 'The steps, with a direct link to your website or app. Withdrawing must be about as easy as agreeing was.',
    law: 'Act s. 5(1)(ii) and 6(4), Rule 3(c)(i)',
  },
  {
    name: 'complain', label: 'How to complain to the Data Protection Board', rows: 2, placeholder: 'e.g. Open https://eventco.example/privacy/complaints for the steps to complain to the Data Protection Board of India',
    help: 'How users can take a complaint to the Data Protection Board of India, with a direct link.',
    law: 'Act s. 5(1)(iii), Rule 3(c)(iii)',
  },
  {
    name: 'agreeStatement', label: 'Agree statement', rows: 2, placeholder: 'e.g. I agree to EventCo using my data to check my identity, as described above',
    help: 'The sentence next to your agree button. The user must actively choose it, so don\'t use a box that is already ticked.',
    law: 'Consent needs a clear affirmative action: Act s. 6(1)',
  },
];

export const DISPLAYED_TEXT_FIELD = {
  name: 'displayedText', label: 'Text shown to the user',
  help: 'The full notice, word for word as users see it. Use plain language, and make it understandable on its own. It must say the same as the fields above, because both are signed.',
  law: 'Act s. 6(3), Rule 3(a) and 3(b)',
};

export const WHAT_CHANGED_FIELD = {
  name: 'whatChanged', label: 'What changed', rows: 2, optional: true, placeholder: 'e.g. Added date of birth',
  help: 'A note for your team. It is not signed, and users never see it.',
};
