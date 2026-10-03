// The SevaPremi Charter — founding document. English source of truth.
// Stored as structured data (not JSX literals) so the page renderer stays
// generic; a Hindi translation is a separate content task.

export type CharterBlock = { type: 'paragraph'; text: string } | { type: 'quote'; lines: string[] };

export type CharterSection = {
  id: string;
  number?: number;
  title: string;
  blocks: CharterBlock[];
};

export type Charter = {
  title: string;
  subtitle: string;
  preamble: CharterSection;
  sections: CharterSection[];
  closing: CharterSection & { callout: string };
};

const p = (text: string): CharterBlock => ({ type: 'paragraph', text });

export const CHARTER: Charter = {
  title: 'The SevaPremi Charter',
  subtitle: 'A movement to build happy neighbourhoods that solve their own problems together.',

  preamble: {
    id: 'preamble',
    title: 'Preamble',
    blocks: [
      p('Strong neighbourhoods create strong societies.'),
      p(
        'When people know each other, trust each other, and work together, even hard problems become solvable.',
      ),
      p(
        'SevaPremi is a movement to help communities reconnect, collaborate, and care for the places they call home.',
      ),
      p(
        'Change is strongest when it begins close to home — on the street where people live, work, learn, pray, shop, and meet every day.',
      ),
      p(
        'Technology can support this work, but people come first. The movement belongs to communities; tools only help them organise.',
      ),
      p('Our dream is simple:'),
      {
        type: 'quote',
        lines: [
          'A neighbourhood where people are not strangers.',
          'Where trust is stronger than fear.',
          'Where problems are solved together.',
          'Where no one feels alone.',
          'And where service becomes part of everyday life.',
        ],
      },
    ],
  },

  sections: [
    {
      id: 'why-we-exist',
      number: 1,
      title: 'Why we exist',
      blocks: [
        p('SevaPremi helps neighbours solve the everyday problems of the place they live.'),
        p(
          'A SevaPremi is simply a person who cares enough to do something for their locality — however small.',
        ),
        p('We want one thing in the end: a happy community where people care for each other.'),
        p(
          'This is not a place for endless complaints, blame, or outrage. It is a place for action.',
        ),
        p(
          'We count success by problems actually solved, trust actually built, and lives genuinely improved — not by noise, popularity, or promises.',
        ),
        p(
          'Most communities already have the people, skills, and spaces they need. What is missing is coordination and trust. SevaPremi exists to bring those together.',
        ),
      ],
    },
    {
      id: 'the-neighbourhood',
      number: 2,
      title: 'The neighbourhood is where change begins',
      blocks: [
        p(
          'Change does not start with one person alone. It starts with a neighbourhood working together.',
        ),
        p(
          'Most problems can be solved close to home — in your street, your locality, your village, your apartment cluster, and the places closest to home.',
        ),
        p(
          'Start at the smallest level that can solve the problem. Rise higher only when you must.',
        ),
        p(
          'For bigger problems, SevaPremi connects localities upward — across cities, districts, states, and the whole country — to learn from and support each other.',
        ),
        p('You may belong to many places, but one of them is always the place you call home.'),
        p(
          'Every locality has the same rights: to meet, to organise, to raise problems, to lead, and to be heard.',
        ),
        p('No central body is ever more powerful than the communities it exists to serve.'),
      ],
    },
    {
      id: 'we-meet-before-we-solve',
      number: 3,
      title: 'We meet before we solve',
      blocks: [
        p('Neighbours cannot solve problems together until they know and trust each other.'),
        p(
          'Local Circles give people an easy reason to meet — reading groups, sports, music, meditation, faith harmony, community meals, arts, cultural activities, and more.',
        ),
        p(
          'Food brings people together like nothing else. Shared meals and potlucks are a main part of how we meet, not an extra.',
        ),
        p(
          'At a shared plate, people meet as human beings first. The officer and the auto driver sit as equals.',
        ),
        p(
          'Communities grow stronger not only by solving problems, but by learning, celebrating, creating, and spending real time together.',
        ),
        p(
          'Joy, celebration, art, and shared experiences are not extras. They are part of what makes a neighbourhood feel alive.',
        ),
        p('We keep a list of free and low-cost places to meet, so money never blocks a gathering.'),
        p(
          'Anyone can start a Circle. It grows through trust and care — not through algorithms or promotion.',
        ),
      ],
    },
    {
      id: 'the-saathi-fellowship',
      number: 4,
      title: 'The Saathi fellowship',
      blocks: [
        p(
          'Saathis are the local helpers and community builders of SevaPremi — the friendly, trusted face of the movement in every area.',
        ),
        p('We aim for one Saathi for every 10,000 people, so help is always nearby.'),
        p(
          'A Saathi connects neighbours, supports local problem-solving, organises gatherings, guides volunteers, and helps people feel less alone.',
        ),
        p('Being a Saathi is service, not a job. It is a path that deepens with every hour given.'),
        p(
          'Leadership here is earned through contribution, trust, and service — never through status or authority.',
        ),
        p('Senior Saathis guide and mentor newer ones. They support; they do not command.'),
        p('Responsibility is spread across many people, not held by a few.'),
        p('Every hour of service is recorded, shown openly, and respected.'),
      ],
    },
    {
      id: 'communities-and-stakeholders',
      number: 5,
      title: 'Communities and stakeholders work together',
      blocks: [
        p(
          'A locality is shaped not only by its residents, but by the institutions and groups around them — schools, local businesses, clinics, resident associations, panchayats, government departments, places of worship, NGOs, and media.',
        ),
        p(
          'Each of them can give something a problem needs — knowledge, time, skills, funds, space, equipment, permissions, or networks.',
        ),
        p('They contribute as partners, not controllers.'),
        p('No institution overrules the collective voice of the locality.'),
        p('Government is a partner in solving problems, not a distant office to wait upon.'),
        p(
          'Where good work already exists, we strengthen it instead of competing with it. Collaboration before duplication.',
        ),
        p(
          'Every contribution stays visible and openly acknowledged. Trust grows when people can see who helped, how decisions were made, and what came of them.',
        ),
      ],
    },
    {
      id: 'seva-builds-skills',
      number: 6,
      title: 'Seva builds skills, confidence, and leadership',
      blocks: [
        p('Service is one of the greatest forms of learning.'),
        p(
          'Every problem solved builds confidence, practical skills, relationships, and the ability to lead.',
        ),
        p(
          'Every neighbourhood already holds untapped strength — unused skills, spare time, lived experience, empty spaces, and people willing to help.',
        ),
        p('Most of it sits idle. Our work is to put it to use close to home.'),
        p(
          'Young people lead here. We give them real responsibility and real opportunities — not small errands.',
        ),
        p(
          'Elders carry knowledge and perspective that every community needs. We bring the two together: energy on one side, experience on the other.',
        ),
        p(
          'The skills built through service stay in the locality. They lift the whole street, not just one CV.',
        ),
      ],
    },
    {
      id: 'share-more-waste-less',
      number: 7,
      title: 'Share more. Waste less.',
      blocks: [
        p('Communities grow stronger when people share resources, reduce waste, and live simply.'),
        p(
          'Repairing, reusing, borrowing, gifting, and sharing often serve a community better than constant buying.',
        ),
        p('What one family no longer needs can still be useful to another.'),
        p(
          'Neighbourhoods save money and cut waste through sharing, local exchange, group buying, repair culture, and support for local makers.',
        ),
        p(
          'Simple living is not about less joy. It is about more meaning and connection with less waste.',
        ),
        p(
          'Our tools stay lightweight and accessible, so participation is possible even on basic devices and limited internet connections.',
        ),
      ],
    },
    {
      id: 'learning-never-stops',
      number: 8,
      title: 'Learning never stops',
      blocks: [
        p('Every neighbourhood is a living classroom.'),
        p('Learning does not end with school, and it does not belong only to institutions.'),
        p(
          'People learn through conversation, mentorship, reading circles, storytelling, local projects, and hands-on service.',
        ),
        p('Elders teach the young. The young teach the elders. Both grow.'),
        p(
          'Every problem solved carries a lesson. We keep the stories — the successes and the failures both.',
        ),
        p('What one neighbourhood learns the hard way, another can use — anywhere in India.'),
      ],
    },
    {
      id: 'affordable-and-accessible',
      number: 9,
      title: 'Affordable and accessible for everyone',
      blocks: [
        p(
          'Taking part in community life stays within reach of the ordinary family. No one is shut out for lack of money.',
        ),
        p(
          'The core of SevaPremi — finding your locality, raising a problem, meeting neighbours, learning, contributing ideas — stays open and accessible to all.',
        ),
        p('Where money is involved, it stays transparent, fair, and turned toward the community.'),
        p(
          'Money raised for a local cause moves responsibly and with full accountability toward the people and work it is meant for.',
        ),
        p('Financial growth never matters more than human trust and community wellbeing.'),
      ],
    },
    {
      id: 'trust-and-dignity',
      number: 10,
      title: 'Trust, dignity, and responsible conduct',
      blocks: [
        p(
          'Everyone is treated with dignity — residents, volunteers, workers, donors, officials, experts, elders, children, and those seeking help.',
        ),
        p(
          'Trust is built slowly, through honesty, reliability, and consistent service. It cannot be bought or simply claimed.',
        ),
        p(
          'Trust can also be lost — through misuse of responsibility, manipulation, cruelty, or dishonesty.',
        ),
        p(
          'When that happens, the locality has fair and respectful ways to raise the concern, review it, and act.',
        ),
        p(
          'Disagreement is natural and welcome. Cruelty, humiliation, hatred, and exploitation are not.',
        ),
        p(
          'We encourage constructive dialogue both offline and online. Public shaming, harassment, and misinformation weaken community trust.',
        ),
        p(
          'SevaPremi welcomes people of every background, belief, language, and profession. It does not exist to spread political hostility, division, or fear.',
        ),
        p(
          'We collect only the information truly needed to support participation. We never sell personal data or treat it as something to exploit.',
        ),
        p(
          'The decisions that matter are guided by people, local realities, and human wisdom — not by machines.',
        ),
      ],
    },
  ],

  closing: {
    id: 'our-shared-direction',
    title: 'Our shared direction',
    blocks: [
      p('Even small acts of care matter.'),
      p(
        'Helping one neighbour, mentoring one child, cleaning one street corner, planting one tree, supporting one elder, bringing five people together — each of these can begin real change.',
      ),
      p(
        'A better society is not built only through big institutions or grand announcements. It is built by ordinary people showing up for each other, again and again.',
      ),
      p(
        'SevaPremi is an invitation to care, contribute, and grow together — beginning where we live.',
      ),
    ],
    callout: 'Stop scrolling. Start solving. Begin where you live.',
  },
};
