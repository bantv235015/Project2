// dummyData.js

export const currentUser = {
  id: 'u1',
  name: 'Sarah Jenkins',
  role: 'Student',
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAkr6t5k1O7CPYsWAQ1Oq0vpqDi-PM5_WYEnzDnFkJWN_MVEMfIpJAkNDJ4l-uZ4k8rUT08_nAujXYXi5i3wgCyYwIRjf_yQ2dDTAc6OnqCcBxAF0n4pfQUBX-Y5-8niDvdCH57MNCSnRJzKpWQv9IPnizelkcK4SiOAeOsOdbH8KYTk4-Gr6_wNE8-cXYcU3rnBBi2TJtN8TIKVdn8AmtB0ho3iWX01U-YxJCAFaDnaj2c7Etm0nz4D8Uoe5ftCxF-3MtG8abseuA',
  coverPhoto: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCLxSh2j8LsIgCtw6OoHiryASadjWwQUVVJEETfrBS8Lodqxtw-uQ5cIhrahoEX_LkOl643tbAhM6Op79vHd7YCASCXijjDvt8bjocqHukHFRaJKrR41Etx36JFjVWUeEyaOVvB40Rwq0V6-N1U19KHFoCOz2JHB0kX5DwACnTKzq0YpsdybU_04EkNwB7f-2dVT8n0P0_kduvFjNerldvhr7um85BZkHO_EAxDJ7pIuPeqpBv1XHnTAUIZLzQGGPgcRm8pCbz3o8Q',
  bio: 'Computer Science Senior • UI/UX Enthusiast • Coffee Dependent',
  location: 'University of Technology',
  stats: {
    posts: 142,
    followers: '8.5k',
    documents: 34
  }
};

export const externalUser = {
  id: 'u2',
  name: 'Prof. Michael Davis',
  role: 'Professor',
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAPlCVSjcXAcuYkJBVzDjFlJ-5sdKxyPZCtgxij7j7qnN1SkhRIxbrIF8C7Auv35RsNdm9bos6ENkVbCyGvKWKrjza2N8UALE2PquX1zovDoX15pGP2BERv46Fl6ScsufCJowkcDgMu0U0FPOefACUpTdKJz5LTWvmHqUc3AuDh7MAX2yFipBfa6CQ6r-21HBUNeNeWakMfWygISsQrB7eykBSVDvCqKozZN8_r1VIekeTjBctsVloGuTJy8bXz-jItiecd5hRVzEo',
  department: 'Stanford University • Department of Computer Science',
  bio: 'Passionate about teaching algorithms, artificial intelligence, and building scalable systems. Always looking to connect with curious minds and collaborate on research.',
  stats: {
    documents: 124,
    followers: '3.2k',
    courses: 12
  }
};

export const posts = [
  {
    id: 'p1',
    author: {
      name: 'Dr. Sarah Jenkins',
      role: 'Teacher',
      department: 'Art Dept',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCz9jv4w5R2pE21jUnhuDcEPKJKVlrbkHcFwfCd3Ty-Q9AdHHeQEXOCO8dZtm1LLgJCnRPvH7kiucPno5Qx3sR8nJLHEAMVR3_5nopeZHUkGdpQiP5QZOZbMt-Y_4xum1JJA5nHht4D63OKdZb_d2k7YOamjpsVuuAtCKaztLTp1h5b6X_c6ApdXHneEUFtH0x7i70l-ik-n5YUvfW9YYcBx8nAKZi3AXi6MK0sA4cOxHm-knXfw2wMKgJvgJxrIgprdLLXLeJnGFk'
    },
    timeAgo: '2h ago',
    content: "Reminder: Your final projects for Modern Art History are due next Friday. Don't forget to submit your portfolios through the assignment portal. Here are some examples of past excellent submissions.",
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAToiX5-u7HSFHElr5cthh1aSTUnhrwmmZWXThbQv7JNZDgn8lticyf2lGQuRWNz2TyvtOcy99qhbZIJspdTzScLcDB-jJp0OvNROGC_scftV6NKXjbxxDHGC2I4sd6belz2DHBy-ez-TIoWDe-2Pj0E9MmQ99ZkTyb49m2-BeGX_QTLVDfrLaJowxgnrgBscvYTQGVt1sM9mODP1LM0ETTzNO7VWFex7SaFaDOlI-AvfdSpirw8V13JO8QOQjt-ZaAQF9r4Z7rIlg',
    likes: 24,
    comments: 5
  },
  {
    id: 'p2',
    author: {
      name: 'Prof. Michael Chang',
      role: 'Teacher',
      department: 'Economics',
      initials: 'MC',
      avatarColor: 'bg-secondary-container text-on-secondary-container'
    },
    timeAgo: '4h ago',
    content: "The study guide for the upcoming mid-term is now available in the Documents section. We will be holding a review session during tomorrow's live class.",
    likes: 42,
    comments: 12
  }
];

export const contacts = {
  teachers: [
    { id: 't1', name: 'Dr. Sarah Jenkins', status: 'online', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCz9jv4w5R2pE21jUnhuDcEPKJKVlrbkHcFwfCd3Ty-Q9AdHHeQEXOCO8dZtm1LLgJCnRPvH7kiucPno5Qx3sR8nJLHEAMVR3_5nopeZHUkGdpQiP5QZOZbMt-Y_4xum1JJA5nHht4D63OKdZb_d2k7YOamjpsVuuAtCKaztLTp1h5b6X_c6ApdXHneEUFtH0x7i70l-ik-n5YUvfW9YYcBx8nAKZi3AXi6MK0sA4cOxHm-knXfw2wMKgJvgJxrIgprdLLXLeJnGFk' },
    { id: 't2', name: 'Prof. Michael Chang', status: 'offline', initials: 'MC', color: 'bg-secondary-container text-on-secondary-container' }
  ],
  students: [
    { id: 's1', name: 'John Doe', status: 'online', initials: 'JD', color: 'bg-primary-fixed text-on-primary-fixed' },
    { id: 's2', name: 'Emma Smith', status: 'online', initials: 'ES', color: 'bg-tertiary-fixed text-on-tertiary-fixed' }
  ],
  parents: [
    { id: 'p1', name: 'Mary Richards', status: 'offline', initials: 'MR', color: 'bg-surface-variant text-on-surface-variant' }
  ]
};

export const chatConversations = [
  { id: 'c1', name: 'Physics 101 Group', type: 'group', unread: 3, time: '10:42 AM', preview: 'Dr. Smith: Remember to submit your assign...', avatarIcon: 'group', avatarColor: 'bg-primary text-on-primary' },
  { id: 'c2', name: 'Sarah Jenkins', type: 'individual', unread: 0, time: 'Yesterday', preview: 'Are we still meeting for the study group?', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAkr6t5k1O7CPYsWAQ1Oq0vpqDi-PM5_WYEnzDnFkJWN_MVEMfIpJAkNDJ4l-uZ4k8rUT08_nAujXYXi5i3wgCyYwIRjf_yQ2dDTAc6OnqCcBxAF0n4pfQUBX-Y5-8niDvdCH57MNCSnRJzKpWQv9IPnizelkcK4SiOAeOsOdbH8KYTk4-Gr6_wNE8-cXYcU3rnBBi2TJtN8TIKVdn8AmtB0ho3iWX01U-YxJCAFaDnaj2c7Etm0nz4D8Uoe5ftCxF-3MtG8abseuA', status: 'online' },
  { id: 'c3', name: 'Prof. Davis', type: 'individual', unread: 0, time: 'Monday', preview: 'I have reviewed your thesis proposal. It...', initials: 'PD', avatarColor: 'bg-secondary text-on-secondary', status: 'offline' }
];

export const chatMessages = [
  { id: 'm1', sender: 'other', text: 'Hey everyone, just a reminder that our mid-term project is due next Friday.', time: '10:30 AM', author: 'Dr. Smith', avatarIcon: 'person' },
  { id: 'm2', sender: 'me', text: 'Thanks Dr. Smith. I have a question about the formatting requirements. Are we using APA or MLA?', time: '10:32 AM' },
  { id: 'm3', sender: 'other', text: 'We will be using APA formatting for this assignment. I uploaded a template to the course documents.', time: '10:35 AM', author: 'Dr. Smith', avatarIcon: 'person' },
  { id: 'm4', sender: 'other', text: 'Great, I see it. Also, are we allowed to work in pairs?', time: '10:38 AM', author: 'Michael T.', avatarIcon: 'person' },
  { id: 'm5', sender: 'me', text: 'I was wondering the same thing. I would love to partner up if possible.', time: '10:40 AM' },
  { id: 'm6', sender: 'other', text: 'Yes, pairs are allowed. Please email me your partner selections by tomorrow evening.', time: '10:42 AM', author: 'Dr. Smith', avatarIcon: 'person' }
];

export const documents = [
  { id: 'd1', name: 'Mathematics 101', type: 'Folder', size: '--', date: 'Oct 24, 2023', icon: 'folder', iconColor: 'text-primary' },
  { id: 'd2', name: 'Science_Syllabus', type: 'Folder', size: '--', date: 'Oct 20, 2023', icon: 'folder', iconColor: 'text-primary' },
  { id: 'd3', name: 'Intro_to_Algebra.pdf', type: 'PDF Document', size: '2.4 MB', date: 'Nov 02, 2023', icon: 'picture_as_pdf', iconColor: 'text-error' },
  { id: 'd4', name: 'Midterm_Review_Notes.docx', type: 'Word Document', size: '1.1 MB', date: 'Nov 01, 2023', icon: 'description', iconColor: 'text-primary' },
  { id: 'd5', name: 'Lab_Setup_Diagram.png', type: 'Image', size: '4.8 MB', date: 'Oct 28, 2023', icon: 'image', iconColor: 'text-secondary-container' }
];

export const liveStreams = [
  {
    id: 'l1',
    title: 'Advanced Physics Q&A: Quantum Mechanics',
    presenter: 'Prof. Jonathan Davis',
    course: 'Physics 401',
    viewers: '1,245',
    thumbnail: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCkr8sXnn1gEWpwpcI2c2b1ydm_CiDG6R3UR0DwijR0a032jDjx5j5DasOx7QwHNNp1AUvQwXsGHHVNnomlIVPeVsyVkas1nF5WZNQ_awEXP99R5YBUlECgS754V22WOAfL24lO_xshypal8gysp7HoAWeUyEhCh11Erfm4iAzzpuwL2AtHfg1Go2RrNjIKkA-o-vC4fMnY3IBmu1841xdkA7RO6x8GN4Yix-z-6hGqsv_jstsKBIPzSzhv2i3wObMlsQM0_hXSVCM',
    presenterAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCVTZh5s9otox6GJw40R-Tuic92A3IgTY8YbtE2aYhaNtlPk2ko7wTnSWl-tQhqphhx-9f8ts-9AnnXOog6tqpOJYLRe8pcHlcoRp77zwNYAFB8symaCRsp00iYiLsi8UVivjgIqVWxV5qo9SVIiY0R1F0UJVO7DLhGt35RSeDS86MPvS_WlM4SPZiAbcoDjakKhDFORk9Ix8iSj3nPozzE9Tequ-09u3_dvm-SQIk-_XO1DvA6zY7s24UVoqIcjpyBrtcBk9e9Z10',
    featured: true
  },
  {
    id: 'l2',
    title: 'Calculus II: Midterm Review Session',
    presenter: 'Dr. Sarah Smith',
    course: 'Mathematics',
    viewers: '342',
    thumbnail: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBwvvJreO18WaqTNr-7XVwWo9qtGKDxNLc1inj96Qgde1KuYhfcpDakjq2w5g6jD0GqFCeSB6OBdTeKo7tGoRWPB1qzYOh3Vxi24IXb8C9ivOyahc24OnL1oIH1SfkgmytrFDPaQxs-iMG5IO_8LNvbsaxnItcUT_asSAxAfNsaD-oyrsk6GRuMX8QmimL-P6Zv_nu0xhgDQTFAXdxlR33NFKoXqVOiYGLlVCEd8FF27P938xxAWyBsgutfFlVapqp4IBlq-BsGqKg',
    presenterAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCFnEE48LfehRCTCKMR77MLa_f-Siqm8FVDgtriqSozfVYWCMmX0TeiE_pfNn9mGRDHY46isar2K8D7mIK__JJHQdobg0imPhWTqEwHXsKiHFDvxjIzaWFWttW7RMfSli0djFOzR69R1E31zDWe1vQJ-prQh6Qb1joRLoc4YC--5NP6nD0moz_apilv1VUDQsCH03JrBUZaVvcOo0qmbxnY2r3_pKHz-Z1dPkyaJCjchEbAqNk-RcQIR-_cyUAvQN19KA2U3jvGZNc',
  },
  {
    id: 'l3',
    title: 'World History: The Industrial Revolution',
    presenter: 'Mr. David Chen',
    course: 'History 101',
    viewers: '189',
    thumbnail: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDu6jDThpw1vHaoq7tBTlZ82sOHDDEfBVCWQWxLmn3iIoo5SjnDb8fhwSVQK0HGMuwwZ2A1Np-byc-2t-6QQ8wgTzFtTMIe_q8e1Bi8CUisVfomQoS1UVq8oKCi1qtyYPi324kQGpbHv7CJQgc8S-Fn_Yb_rp-2-cpGbDSA-UYNVKxspboTOYmxjcxXvDvoUx1hojU8alH8jdnrKh75orNUfz8vfcKLicmV2r3V4B6IrozLUg9ku0Qigm7sPZrwsCPVKlNxXFbJVf4',
    presenterAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA7hHwkajMpsQ5Xy0VVXYuNT9Nh7topJdANS2xt7R-PHr1kuRGEhEL2N3za63OFY0l9sgyNHjd75bGlK0L9yS3YEmskeVJ7vHLo5hxaYh4iGvBJv2D-UnwE8zcxHLtYbdi0XnBVh02nNhC6U-9pgRfgOD8LpPAWZwjq_OnSTsOIJBNYLzd7pAVJYi4XvoEjtUzukiMQUduLlCHp6QfWH2SF7c5U70HtebxJGGb91ZxMihol-b2l8BZEM5Uwde16QZ2OFw5IOQd8cQg',
  },
  {
    id: 'l4',
    title: 'Intro to Python: Building Your First App',
    presenter: 'Ms. Priya Patel',
    course: 'CompSci',
    viewers: '876',
    thumbnail: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCKnJnZk-VsjnjvB9TH3OQ4zPlEi5sr2i64dfiagGKUflvgxtw4Uwbu4NfIA13CEhsHnbT4UtP0EMHcdOEC0qvbbCKZJ-be__-jny1syD0Uz-k0snKBMUOz6FDVgaCMKgdi5Bq3ZzTjRHkAMCi3BmXxwWmUqy08bYMgesMEDfmSCR_nCS6XRjlVWH1Tp4e7ZjH1h9p_eONhtktSi_y2hEJyQk2zPnYcGgHsfvpBHHza5BVqmrp3IlHcztjXdVLfSSlwy0U57--XtO8',
    presenterAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCjkDO87XdFliHwAn2JEDGy4oqxFyA6CZ3hnUJWXLq0ZA4oRY9zXlcRVfLnuG49BXYtneJSHhkBPd988LPzGJm7QUPjfQUXtAKW3EqNix3rmh4ccEay1sNPIuWNJIWr4QTbgLDHNQEqnUUYxHLctiYvLNY6UG5wzrJ1iRuLV2LFLCS9u5GqyWPXyI1bhjiEtjp8fOeKEd8CFqNO1105s4_3tn6lGGm_Tjg0kYwGcQK2ybCvHkfO2hSD3q_H31Bbk23-tU_bmtlPfno',
  },
  {
    id: 'l5',
    title: 'Modern American Literature Discussion',
    presenter: 'Mr. Robert Thompson',
    course: 'Literature',
    viewers: '215',
    thumbnail: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCsYpJxGZFdPnoX9lLwC9n9qCzJ4M5GToY7ydLV9hY9R99Hs7gmyyMgT_UKuPQX5uQ0GP_Ztm3qWHd7a16l_wPHGIWapclBkfWMyeMsbFBC2FRrlzbxZ4W0gF9n_V3wHAUPGKreID4Md8-x2tFVE7Qvi3162GGk5KyayXr7AdSFYGhUvfhP1vKAc4pb-PftzZztN6Etf-G8CJedx9jYNbuopZ8BDy75goHfh-sFLHk2oMK9oP4l3vqZYeurdq2kPuEJ5bYAXWI99e4',
    presenterAvatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA3RZl8sYhfdF23JEIVKKClogAobHYhwkBY5a4xydYAoSgNj3oM9hYerUeDnyYzX23_NYoVxqBP7mSTBIUfjiUPmzCnmuNgEiOlSQdh3d7Gfp5ptJvkZe6YqdNNV7zDkXALLTowoJSMAxWk2iKQPDCSK3zHxVWuqfeoVAcVenePnD091ccgYgwsSO-Wt87nGftpYXDbRPYT3td_o-cblatduhlB2TKiQQeeMJJ7pid3hkUUX7r4NlsXnoWeMnSdcwoAn9C7znZewuM',
  }
];
