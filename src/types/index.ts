export type UserRole = 'student' | 'community' | 'staff' | 'admin';

export type BookCondition = 'New' | 'Like New' | 'Good' | 'Fair';

export const BOOK_CATEGORIES = [
  'Science & Astronomy',
  'Computer Science',
  'Literature & Fiction',
  'Natural History & Ecology',
  'Architecture & Design',
  'Mathematics',
  'History & Civics',
  'Academic Textbooks',
  'Young Readers',
] as const;

export const BOOK_CONDITIONS: BookCondition[] = ['New', 'Like New', 'Good', 'Fair'];

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  institution?: string;
  bio?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface Book {
  _id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  description: string;
  condition: BookCondition;
  publisher?: string;
  publicationYear?: string;
  coverImage?: string;
  totalCopies: number;
  availableCopies: number;
  shelfLocation?: string;
  isFeatured?: boolean;
  donatedBy?: { _id: string; name: string; institution?: string; role?: string } | null;
  addedBy?: { _id: string; name: string; role?: string } | null;
  createdAt: string;
}

export interface Donation {
  _id: string;
  donor: User | { _id: string; name: string; role?: string; institution?: string } | string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  description: string;
  condition: BookCondition;
  coverImage?: string;
  copies: number;
  pickupPreference?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNotes?: string;
  reviewedBy?: { _id: string; name: string; role: string } | null;
  reviewedAt?: string | null;
  approvedBook?: { _id: string; title: string; availableCopies: number; totalCopies: number } | string | null;
  createdAt: string;
}

export interface BorrowRequest {
  _id: string;
  book: Book | string;
  borrower: User | { _id: string; name: string; email?: string; role?: string; institution?: string } | string;
  status: 'pending' | 'approved' | 'rejected' | 'return_requested' | 'returned';
  requestNotes?: string;
  staffNotes?: string;
  approvedBy?: { _id: string; name: string; role: string } | null;
  borrowedAt?: string | null;
  dueDate?: string | null;
  returnedAt?: string | null;
  createdAt: string;
}

export interface ReturnRequest {
  _id: string;
  borrowRequest: BorrowRequest | string;
  book: Book | string;
  borrower: User | { _id: string; name: string; email?: string; role?: string } | string;
  conditionOnReturn: BookCondition | 'Damaged';
  notes?: string;
  status: 'pending' | 'confirmed' | 'rejected';
  staffNotes?: string;
  confirmedAt?: string | null;
  createdAt: string;
}

export interface ExchangeListing {
  _id: string;
  owner: { _id: string; name: string; institution?: string; role?: string } | string;
  offeredBookTitle: string;
  offeredAuthor: string;
  offeredIsbn?: string;
  offeredCategory: string;
  offeredCondition: BookCondition;
  offeredDescription: string;
  offeredCoverImage?: string;
  wantedBookTitle?: string;
  wantedCategory?: string;
  location?: string;
  status: 'available' | 'pending_swap' | 'completed' | 'removed';
  createdAt: string;
}

export interface ExchangeRequest {
  _id: string;
  listing: ExchangeListing | string;
  requester: { _id: string; name: string; email?: string; institution?: string } | string;
  owner: { _id: string; name: string; email?: string; institution?: string } | string;
  proposedBookTitle: string;
  proposedAuthor: string;
  proposedIsbn?: string;
  proposedCondition: BookCondition;
  proposedNotes?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
  respondedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface AppNotification {
  _id: string;
  recipient: string;
  type: 'donation' | 'borrow' | 'return' | 'exchange' | 'due_date' | 'system';
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  relatedId?: string;
  createdAt: string;
}

export interface ActivityLog {
  _id: string;
  actor: { _id: string; name: string; role?: string; email?: string } | string;
  action: string;
  entityType: 'user' | 'book' | 'donation' | 'borrow' | 'return' | 'exchange' | 'system';
  entityId?: string;
  summary: string;
  createdAt: string;
}

export interface DatabaseHealth {
  configured: boolean;
  connected: boolean;
  state: string;
  dbName?: string | null;
  message: string;
}

export interface PublicStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  totalMembers: number;
  activeBorrows: number;
  completedExchanges: number;
  approvedDonations: number;
  availableExchangeListings: number;
}
