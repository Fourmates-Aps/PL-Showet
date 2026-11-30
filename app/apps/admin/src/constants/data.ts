import { NavItem } from '@/types';

export type Product = {
  photo_url: string;
  name: string;
  description: string;
  created_at: string;
  price: number;
  id: number;
  category: string;
  updated_at: string;
};

//Info: The following data is used for the sidebar navigation and Cmd K bar.
export const navItems: NavItem[] = [
  {
    title: 'Dashboard',
    url: '/dashboard/overview',
    icon: 'reportAnalytics',
    isActive: false,
    shortcut: ['n', 'd'],
    items: [] // Empty array as there are no child items for Dashboard
  },
  {
    title: 'Content',
    url: '/dashboard/content',
    icon: 'tv',
    shortcut: ['n', 'c'],
    isActive: false,
    items: [] // No child items
  },
  {
    title: 'Podcast Stats',
    url: '/dashboard/content/stats',
    icon: 'headphones',
    shortcut: ['n', 'a'],
    isActive: false,
    items: []
  },
  {
    title: 'Podcast Categories',
    url: '/dashboard/content/categories',
    icon: 'media',
    shortcut: ['n', 'a'],
    isActive: false,
    items: []
  },
  {
    title: 'Notifications',
    url: '/dashboard/notifications',
    icon: 'bell',
    shortcut: ['n', 'b'],
    isActive: false,
    items: []
  },
  {
    title: 'User Management',
    url: '/dashboard/users',
    icon: 'userPen',
    shortcut: ['n', 'u'],
    isActive: false,
    items: []
  },
  {
    title: 'Members',
    url: '/dashboard/members',
    icon: 'user',
    shortcut: ['n', 'm'],
    isActive: false,
    items: []
  },
  {
    title: 'RevenueCat Sync',
    url: '/dashboard/rc-resync',
    icon: 'billing',
    shortcut: ['n', 'r'],
    isActive: false,
    items: []
  },
  {
    title: 'Card Backgrounds',
    url: '/dashboard/members/backgrounds',
    icon: 'media',
    shortcut: ['n', 'g'],
    isActive: false,
    items: []
  },
  {
    title: 'Rejser Backgrounds',
    url: '/dashboard/rejser/backgrounds',
    icon: 'media',
    shortcut: ['n', 'j'],
    isActive: false,
    items: []
  },
  {
    title: 'Teams',
    url: '/dashboard/clubs',
    icon: 'shirt',
    shortcut: ['n', 't'],
    isActive: false,
    items: []
  },
  {
    title: 'Fixtures',
    url: '/dashboard/fixtures',
    icon: 'trophy',
    shortcut: ['n', 'f'],
    isActive: false,
    items: []
  },
  {
    title: 'Player of the Week',
    url: '/dashboard/fixtures/player-of-the-week',
    icon: 'shirt',
    shortcut: ['n', 'p'],
    isActive: false,
    items: []
  },
  {
    title: 'Fixtures Stats',
    url: '/dashboard/fixtures/reporting',
    icon: 'reportAnalytics',
    shortcut: ['n', 's'],
    isActive: false,
    items: []
  },
  {
    title: 'Quizzes',
    url: '/dashboard/quizzes',
    icon: 'trophy',
    shortcut: ['n', 'q'],
    isActive: false,
    items: []
  },
  {
    title: 'Fixtures Prizes',
    url: '/dashboard/fixtures/prizes',
    icon: 'product',
    shortcut: ['n', 'p'],
    isActive: false,
    items: []
  },
  {
    title: 'Fixtures Main Prizes',
    url: '/dashboard/fixtures/main-prizes',
    icon: 'trophy',
    shortcut: ['n', 'z'],
    isActive: false,
    items: []
  },
  {
    title: 'Fixtures Corrections',
    url: '/dashboard/fixtures/corrections',
    icon: 'userPen',
    shortcut: ['n', 'c'],
    isActive: false,
    items: []
  },
  {
    title: 'Membership Benefits',
    url: '/dashboard/membership/benefits',
    icon: 'gift',
    shortcut: ['n', 'y'],
    isActive: false,
    items: []
  },
  {
    title: 'Rabatkoder',
    url: '/dashboard/rabatkoder',
    icon: 'billing',
    shortcut: ['n', 'r'],
    isActive: false,
    items: []
  },
  {
    title: 'Prize Draw',
    url: '/dashboard/wheel',
    icon: 'gift',
    shortcut: ['n', 'h'],
    isActive: false,
    items: []
  },
  {
    title: 'Draws',
    url: '/dashboard/draws',
    icon: 'pizza',
    shortcut: ['n', 'w'],
    isActive: false,
    items: []
  },
  // {
  //   title: 'Account',
  //   url: '#', // Placeholder as there is no direct link for the parent
  //   icon: 'billing',
  //   isActive: true,

  //   items: [
  //     {
  //       title: 'Profile',
  //       url: '/dashboard/profile',
  //       icon: 'userPen',
  //       shortcut: ['m', 'm']
  //     },
  //     {
  //       title: 'Login',
  //       shortcut: ['l', 'l'],
  //       url: '/',
  //       icon: 'login'
  //     }
  //   ]
  // },
  // {
  //   title: 'Kanban',
  //   url: '/dashboard/kanban',
  //   icon: 'kanban',
  //   shortcut: ['k', 'k'],
  //   isActive: false,
  //   items: [] // No child items
  // }
];

export interface SaleUser {
  id: number;
  name: string;
  email: string;
  amount: string;
  image: string;
  initials: string;
}

export const recentSalesData: SaleUser[] = [
  {
    id: 1,
    name: 'Olivia Martin',
    email: 'olivia.martin@email.com',
    amount: '+$1,999.00',
    image: 'https://api.slingacademy.com/public/sample-users/1.png',
    initials: 'OM'
  },
  {
    id: 2,
    name: 'Jackson Lee',
    email: 'jackson.lee@email.com',
    amount: '+$39.00',
    image: 'https://api.slingacademy.com/public/sample-users/2.png',
    initials: 'JL'
  },
  {
    id: 3,
    name: 'Isabella Nguyen',
    email: 'isabella.nguyen@email.com',
    amount: '+$299.00',
    image: 'https://api.slingacademy.com/public/sample-users/3.png',
    initials: 'IN'
  },
  {
    id: 4,
    name: 'William Kim',
    email: 'will@email.com',
    amount: '+$99.00',
    image: 'https://api.slingacademy.com/public/sample-users/4.png',
    initials: 'WK'
  },
  {
    id: 5,
    name: 'Sofia Davis',
    email: 'sofia.davis@email.com',
    amount: '+$39.00',
    image: 'https://api.slingacademy.com/public/sample-users/5.png',
    initials: 'SD'
  }
];
