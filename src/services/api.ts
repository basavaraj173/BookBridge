import { ensureSupabaseInitialized, getSupabaseClient } from '../lib/supabase.ts';
import type {
  ActivityLog,
  AppNotification,
  Book,
  BookCondition,
  BorrowRequest,
  DatabaseHealth,
  Donation,
  ExchangeListing,
  ExchangeRequest,
  PublicStats,
  ReturnRequest,
  User,
  UserRole,
} from '../types/index.ts';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new ApiError(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
      503
    );
  }
  return client;
}

function unwrapError(err: { message?: string; code?: string } | null, fallback: string): never {
  const msg = err?.message || fallback;
  throw new ApiError(msg, 400);
}

// ---------- Mappers from PostgreSQL snake_case rows to domain models ----------

function mapProfile(row: Record<string, unknown>): User {
  return {
    _id: String(row.id),
    name: String(row.name || 'Library Member'),
    email: String(row.email || ''),
    phone: row.phone ? String(row.phone) : '',
    role: (row.role as UserRole) || 'student',
    institution: row.institution ? String(row.institution) : '',
    bio: row.bio ? String(row.bio) : '',
    isActive: row.is_active !== false,
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function mapPublicProfile(row: unknown): { _id: string; name: string; role?: string; institution?: string } | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  if (!r.id) return null;
  return {
    _id: String(r.id),
    name: String(r.name || 'Member'),
    role: r.role ? String(r.role) : undefined,
    institution: r.institution ? String(r.institution) : '',
  };
}

function mapBook(row: Record<string, unknown>): Book {
  return {
    _id: String(row.id),
    title: String(row.title),
    author: String(row.author),
    isbn: String(row.isbn),
    category: String(row.category),
    description: String(row.description),
    condition: (row.condition as BookCondition) || 'Good',
    publisher: row.publisher ? String(row.publisher) : undefined,
    publicationYear: row.publication_year ? String(row.publication_year) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : '',
    totalCopies: Number(row.total_copies ?? 1),
    availableCopies: Number(row.available_copies ?? 0),
    shelfLocation: row.shelf_location ? String(row.shelf_location) : 'Main Reading Room',
    isFeatured: Boolean(row.is_featured),
    donatedBy: mapPublicProfile(row.donated_by_profile),
    addedBy: mapPublicProfile(row.added_by_profile),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapDonation(row: Record<string, unknown>): Donation {
  const donorObj = mapPublicProfile(row.donor_profile);
  const reviewedByObj = mapPublicProfile(row.reviewed_by_profile);
  const approvedBookRaw = row.approved_book as Record<string, unknown> | null | undefined;
  return {
    _id: String(row.id),
    donor: donorObj || String(row.donor_id),
    title: String(row.title),
    author: String(row.author),
    isbn: String(row.isbn),
    category: String(row.category),
    description: String(row.description),
    condition: (row.condition as BookCondition) || 'Good',
    coverImage: row.cover_image ? String(row.cover_image) : '',
    copies: Number(row.copies ?? 1),
    pickupPreference: row.pickup_preference ? String(row.pickup_preference) : undefined,
    status: (row.status as Donation['status']) || 'pending',
    reviewNotes: row.review_notes ? String(row.review_notes) : '',
    reviewedBy: reviewedByObj ? { _id: reviewedByObj._id, name: reviewedByObj.name, role: reviewedByObj.role || 'staff' } : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    approvedBook: approvedBookRaw?.id
      ? {
          _id: String(approvedBookRaw.id),
          title: String(approvedBookRaw.title),
          availableCopies: Number(approvedBookRaw.available_copies ?? 0),
          totalCopies: Number(approvedBookRaw.total_copies ?? 0),
        }
      : row.approved_book_id
        ? String(row.approved_book_id)
        : null,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapBorrow(row: Record<string, unknown>): BorrowRequest {
  const bookRaw = row.book as Record<string, unknown> | null | undefined;
  const borrowerObj = mapPublicProfile(row.borrower_profile);
  const approvedByObj = mapPublicProfile(row.approved_by_profile);
  return {
    _id: String(row.id),
    book: bookRaw?.id ? mapBook(bookRaw) : String(row.book_id),
    borrower: borrowerObj || String(row.borrower_id),
    status: (row.status as BorrowRequest['status']) || 'pending',
    requestNotes: row.request_notes ? String(row.request_notes) : '',
    staffNotes: row.staff_notes ? String(row.staff_notes) : '',
    approvedBy: approvedByObj ? { _id: approvedByObj._id, name: approvedByObj.name, role: approvedByObj.role || 'staff' } : null,
    borrowedAt: row.borrowed_at ? String(row.borrowed_at) : null,
    dueDate: row.due_date ? String(row.due_date) : null,
    returnedAt: row.returned_at ? String(row.returned_at) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapReturn(row: Record<string, unknown>): ReturnRequest {
  const bookRaw = row.book as Record<string, unknown> | null | undefined;
  const borrowerObj = mapPublicProfile(row.borrower_profile);
  return {
    _id: String(row.id),
    borrowRequest: String(row.borrow_request_id),
    book: bookRaw?.id ? mapBook(bookRaw) : String(row.book_id),
    borrower: borrowerObj || String(row.borrower_id),
    conditionOnReturn: (row.condition_on_return as ReturnRequest['conditionOnReturn']) || 'Good',
    notes: row.notes ? String(row.notes) : '',
    status: (row.status as ReturnRequest['status']) || 'pending',
    staffNotes: row.staff_notes ? String(row.staff_notes) : '',
    confirmedAt: row.confirmed_at ? String(row.confirmed_at) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapListing(row: Record<string, unknown>): ExchangeListing {
  const ownerObj = mapPublicProfile(row.owner_profile);
  return {
    _id: String(row.id),
    owner: ownerObj || String(row.owner_id),
    offeredBookTitle: String(row.offered_book_title),
    offeredAuthor: String(row.offered_author),
    offeredIsbn: row.offered_isbn ? String(row.offered_isbn) : '',
    offeredCategory: String(row.offered_category),
    offeredCondition: (row.offered_condition as BookCondition) || 'Good',
    offeredDescription: String(row.offered_description),
    offeredCoverImage: row.offered_cover_image ? String(row.offered_cover_image) : '',
    wantedBookTitle: row.wanted_book_title ? String(row.wanted_book_title) : '',
    wantedCategory: row.wanted_category ? String(row.wanted_category) : '',
    location: row.location ? String(row.location) : '',
    status: (row.status as ExchangeListing['status']) || 'available',
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapExchangeRequest(row: Record<string, unknown>): ExchangeRequest {
  const listingRaw = row.listing as Record<string, unknown> | null | undefined;
  const requesterObj = mapPublicProfile(row.requester_profile);
  const ownerObj = mapPublicProfile(row.owner_profile);
  return {
    _id: String(row.id),
    listing: listingRaw?.id ? mapListing(listingRaw) : String(row.listing_id),
    requester: requesterObj || String(row.requester_id),
    owner: ownerObj || String(row.owner_id),
    proposedBookTitle: String(row.proposed_book_title),
    proposedAuthor: String(row.proposed_author),
    proposedIsbn: row.proposed_isbn ? String(row.proposed_isbn) : '',
    proposedCondition: (row.proposed_condition as BookCondition) || 'Good',
    proposedNotes: row.proposed_notes ? String(row.proposed_notes) : '',
    status: (row.status as ExchangeRequest['status']) || 'pending',
    respondedAt: row.responded_at ? String(row.responded_at) : null,
    completedAt: row.completed_at ? String(row.completed_at) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapNotification(row: Record<string, unknown>): AppNotification {
  return {
    _id: String(row.id),
    recipient: String(row.recipient_id),
    type: (row.type as AppNotification['type']) || 'system',
    title: String(row.title),
    message: String(row.message),
    link: row.link ? String(row.link) : undefined,
    isRead: Boolean(row.is_read),
    relatedId: row.related_id ? String(row.related_id) : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapActivity(row: Record<string, unknown>): ActivityLog {
  const actorObj = mapPublicProfile(row.actor_profile);
  return {
    _id: String(row.id),
    actor: actorObj || String(row.actor_id),
    action: String(row.action),
    entityType: (row.entity_type as ActivityLog['entityType']) || 'system',
    entityId: row.entity_id ? String(row.entity_id) : '',
    summary: String(row.summary),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

async function getCurrentUserId(): Promise<string> {
  const client = requireClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    throw new ApiError('Authentication required. Please sign in.', 401);
  }
  return data.user.id;
}

function sanitizeImageUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

// ---------- Recently viewed UI helper (localStorage cache of real book IDs) ----------
const RECENT_KEY = 'bookbridge_recently_viewed';

export function recordRecentlyViewedBook(book: Book) {
  try {
    const existing = getRecentlyViewedBooks().filter((b) => b._id !== book._id);
    const next = [
      {
        _id: book._id,
        title: book.title,
        author: book.author,
        coverImage: book.coverImage,
        availableCopies: book.availableCopies,
        category: book.category,
      },
      ...existing,
    ].slice(0, 4);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRecentlyViewedBooks(): Array<
  Pick<Book, '_id' | 'title' | 'author' | 'coverImage' | 'availableCopies' | 'category'>
> {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// ---------- Unified Supabase API ----------

export const api = {
  health: async (): Promise<{ ok: boolean; service: string; database: DatabaseHealth }> => {
    const database = await ensureSupabaseInitialized();
    return { ok: true, service: 'BookBridge Supabase API', database };
  },

  auth: {
    status: async (): Promise<{ dbConnected: boolean; hasAdmin: boolean; setupCodeRequired: boolean }> => {
      const database = await ensureSupabaseInitialized();
      if (!database.connected) {
        return { dbConnected: false, hasAdmin: false, setupCodeRequired: false };
      }
      const client = requireClient();
      const { data, error } = await client.rpc('has_admin_user');
      if (error) {
        return { dbConnected: true, hasAdmin: true, setupCodeRequired: false };
      }
      return {
        dbConnected: true,
        hasAdmin: Boolean(data),
        setupCodeRequired: false,
      };
    },

    register: async (payload: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      institution?: string;
      phone?: string;
    }): Promise<{ user: User; needsEmailConfirmation: boolean }> => {
      const client = requireClient();
      const email = payload.email.trim().toLowerCase();
      const name = payload.name.trim();
      const { data, error } = await client.auth.signUp({
        email,
        password: payload.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
          data: {
            name,
            phone: (payload.phone || '').trim(),
            role: payload.role,
            institution: (payload.institution || '').trim(),
          },
        },
      });
      if (error) unwrapError(error, 'Unable to create account.');
      if (!data.user) throw new ApiError('Registration did not return a user account.');

      if (!data.session) {
        // Email confirmation is enabled on the Supabase project
        return {
          needsEmailConfirmation: true,
          user: {
            _id: data.user.id,
            name,
            email,
            phone: payload.phone || '',
            role: payload.role,
            institution: payload.institution || '',
            isActive: true,
          },
        };
      }

      const { data: profileRow, error: profileErr } = await client
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profileErr || !profileRow) {
        return {
          needsEmailConfirmation: false,
          user: {
            _id: data.user.id,
            name,
            email,
            phone: payload.phone || '',
            role: payload.role,
            institution: payload.institution || '',
            isActive: true,
          },
        };
      }
      return {
        needsEmailConfirmation: false,
        user: mapProfile(profileRow as Record<string, unknown>),
      };
    },

    login: async (payload: { email: string; password: string }): Promise<{ user: User }> => {
      const client = requireClient();
      const { data, error } = await client.auth.signInWithPassword({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      });
      if (error) unwrapError(error, 'Invalid email or password.');
      if (!data.user) throw new ApiError('Sign in failed.');

      const { data: profileRow, error: profileErr } = await client
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileErr || !profileRow) {
        throw new ApiError('Member profile could not be loaded. Ensure supabase/schema.sql has been executed.', 400);
      }

      const mapped = mapProfile(profileRow as Record<string, unknown>);
      if (mapped.isActive === false) {
        await client.auth.signOut();
        throw new ApiError('Your library account is currently suspended. Contact an Administrator.', 403);
      }

      // Sync any due date notifications quietly
      void client.rpc('sync_due_date_notifications');
      return { user: mapped };
    },

    logout: async (): Promise<void> => {
      const client = getSupabaseClient();
      if (client) {
        await client.auth.signOut();
      }
    },

    requestPasswordReset: async (email: string): Promise<void> => {
      const client = requireClient();
      const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) unwrapError(error, 'Unable to send password reset email.');
    },

    updatePassword: async (newPassword: string): Promise<void> => {
      const client = requireClient();
      const { error } = await client.auth.updateUser({ password: newPassword });
      if (error) unwrapError(error, 'Unable to update password.');
    },

    me: async (): Promise<{ user: User | null }> => {
      const client = getSupabaseClient();
      if (!client) return { user: null };
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData.session?.user) return { user: null };

      const { data: profileRow, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', sessionData.session.user.id)
        .single();

      if (error || !profileRow) return { user: null };
      const mapped = mapProfile(profileRow as Record<string, unknown>);
      if (mapped.isActive === false) {
        await client.auth.signOut();
        return { user: null };
      }

      void client.rpc('sync_due_date_notifications');
      return { user: mapped };
    },
  },

  stats: {
    public: async (): Promise<{ dbConnected: boolean; stats: PublicStats | null; featuredBooks: Book[] }> => {
      const db = await ensureSupabaseInitialized();
      if (!db.connected) {
        return { dbConnected: false, stats: null, featuredBooks: [] };
      }
      const client = requireClient();
      const [statsRes, featuredRes] = await Promise.all([
        client.rpc('get_public_stats'),
        client
          .from('books')
          .select('*, donated_by_profile:public_profiles!donated_by(id, name, institution, role)')
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

      const stats = (statsRes.data as PublicStats | null) ?? null;
      const featuredBooks = (featuredRes.data || []).map((r) => mapBook(r as Record<string, unknown>));
      return { dbConnected: true, stats, featuredBooks };
    },

    dashboard: async () => {
      const client = requireClient();
      const userId = await getCurrentUserId();
      await client.rpc('sync_due_date_notifications');

      const [
        allBorrowsRes,
        donationsRes,
        listingsRes,
        incomingRes,
        outgoingRes,
        activitiesRes,
        recommendedRes,
      ] = await Promise.all([
        client
          .from('borrow_requests')
          .select('*, book:books(*)')
          .eq('borrower_id', userId)
          .order('due_date', { ascending: true, nullsFirst: false }),
        client
          .from('donations')
          .select('*, approved_book:books!approved_book_id(id, title, available_copies, total_copies)')
          .eq('donor_id', userId)
          .order('created_at', { ascending: false })
          .limit(10),
        client
          .from('exchange_listings')
          .select('*')
          .eq('owner_id', userId)
          .neq('status', 'removed')
          .order('created_at', { ascending: false })
          .limit(10),
        client
          .from('exchange_requests')
          .select('*, listing:exchange_listings(*), requester_profile:public_profiles!requester_id(id, name, institution)')
          .eq('owner_id', userId)
          .eq('status', 'pending')
          .order('created_at', { ascending: false }),
        client
          .from('exchange_requests')
          .select('*, listing:exchange_listings(*), owner_profile:public_profiles!owner_id(id, name, institution)')
          .eq('requester_id', userId)
          .in('status', ['pending', 'accepted'])
          .order('created_at', { ascending: false }),
        client
          .from('activity_logs')
          .select('*, actor_profile:public_profiles!actor_id(id, name, role)')
          .eq('actor_id', userId)
          .order('created_at', { ascending: false })
          .limit(12),
        client
          .from('books')
          .select('*')
          .gt('available_copies', 0)
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

      const allBorrows = (allBorrowsRes.data || []).map((r) => mapBorrow(r as Record<string, unknown>));
      const borrowedBooks = allBorrows.filter(
        (b) => b.status === 'approved' || b.status === 'return_requested'
      );
      const pendingBorrowRequests = allBorrows.filter((b) => b.status === 'pending');

      return {
        allBorrows,
        borrowedBooks,
        pendingBorrowRequests,
        donatedBooks: (donationsRes.data || []).map((r) => mapDonation(r as Record<string, unknown>)),
        myListings: (listingsRes.data || []).map((r) => mapListing(r as Record<string, unknown>)),
        incomingExchangeRequests: (incomingRes.data || []).map((r) => mapExchangeRequest(r as Record<string, unknown>)),
        outgoingExchangeRequests: (outgoingRes.data || []).map((r) => mapExchangeRequest(r as Record<string, unknown>)),
        recentActivities: (activitiesRes.data || []).map((r) => mapActivity(r as Record<string, unknown>)),
        recommendedBooks: (recommendedRes.data || []).map((r) => mapBook(r as Record<string, unknown>)),
      };
    },
  },

  books: {
    list: async (params?: {
      q?: string;
      category?: string;
      availability?: string;
      featured?: boolean;
      sort?: 'newest' | 'title' | 'popular';
    }): Promise<{ books: Book[]; total: number; dbConnected: boolean }> => {
      const db = await ensureSupabaseInitialized();
      if (!db.connected) return { books: [], total: 0, dbConnected: false };

      const client = requireClient();
      let query = client
        .from('books')
        .select('*, donated_by_profile:public_profiles!donated_by(id, name, institution, role)')
        .limit(120);

      if (params?.category && params.category !== 'All') {
        query = query.eq('category', params.category);
      }
      if (params?.availability === 'available') {
        query = query.gt('available_copies', 0);
      } else if (params?.availability === 'unavailable') {
        query = query.eq('available_copies', 0);
      }
      if (params?.featured) {
        query = query.eq('is_featured', true);
      }
      if (params?.q) {
        const clean = params.q.replace(/[%_,()]/g, '').trim();
        if (clean) {
          query = query.or(`title.ilike.%${clean}%,author.ilike.%${clean}%,isbn.ilike.%${clean}%`);
        }
      }

      if (params?.sort === 'title') {
        query = query.order('title', { ascending: true });
      } else if (params?.sort === 'popular') {
        query = query.order('is_featured', { ascending: false }).order('total_copies', { ascending: false });
      } else {
        query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
      }

      const { data, error } = await query;
      if (error) unwrapError(error, 'Failed to load books.');
      const books = (data || []).map((r) => mapBook(r as Record<string, unknown>));
      return { books, total: books.length, dbConnected: true };
    },

    getById: async (id: string): Promise<{ book: Book; userBorrowStatus: string | null }> => {
      const client = requireClient();
      const { data: bookRow, error } = await client
        .from('books')
        .select(
          '*, donated_by_profile:public_profiles!donated_by(id, name, role, institution), added_by_profile:public_profiles!added_by(id, name, role)'
        )
        .eq('id', id)
        .single();

      if (error || !bookRow) {
        throw new ApiError('Book not found.', 404);
      }

      let userBorrowStatus: string | null = null;
      const { data: sessionData } = await client.auth.getSession();
      if (sessionData.session?.user) {
        const { data: borrowRow } = await client
          .from('borrow_requests')
          .select('status')
          .eq('book_id', id)
          .eq('borrower_id', sessionData.session.user.id)
          .in('status', ['pending', 'approved', 'return_requested'])
          .maybeSingle();
        if (borrowRow?.status) {
          userBorrowStatus = String(borrowRow.status);
        }
      }

      const book = mapBook(bookRow as Record<string, unknown>);
      recordRecentlyViewedBook(book);
      return { book, userBorrowStatus };
    },

    create: async (payload: Partial<Book>): Promise<{ book: Book }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();
      const totalCopies = Math.max(1, Math.min(Number(payload.totalCopies) || 1, 200));

      const { data, error } = await client
        .from('books')
        .insert({
          title: (payload.title || '').trim(),
          author: (payload.author || '').trim(),
          isbn: (payload.isbn || '').trim(),
          category: (payload.category || 'Academic Textbooks').trim(),
          description: (payload.description || '').trim(),
          condition: payload.condition || 'Good',
          publisher: (payload.publisher || 'Community Edition').trim(),
          publication_year: (payload.publicationYear || '').trim(),
          cover_image: sanitizeImageUrl(payload.coverImage),
          total_copies: totalCopies,
          available_copies: totalCopies,
          shelf_location: (payload.shelfLocation || 'Main Reading Room').trim(),
          is_featured: Boolean(payload.isFeatured),
          added_by: userId,
        })
        .select('*')
        .single();

      if (error || !data) unwrapError(error, 'Failed to add book.');

      await client.from('activity_logs').insert({
        actor_id: userId,
        action: 'book_created',
        entity_type: 'book',
        entity_id: String(data.id),
        summary: `Added "${data.title}" (${totalCopies} copies) to the library catalogue`,
      });

      return { book: mapBook(data as Record<string, unknown>) };
    },

    update: async (id: string, payload: Partial<Book>): Promise<{ book: Book }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();

      const updateFields: Record<string, unknown> = {};
      if (payload.title !== undefined) updateFields.title = payload.title.trim();
      if (payload.author !== undefined) updateFields.author = payload.author.trim();
      if (payload.isbn !== undefined) updateFields.isbn = payload.isbn.trim();
      if (payload.category !== undefined) updateFields.category = payload.category.trim();
      if (payload.description !== undefined) updateFields.description = payload.description.trim();
      if (payload.condition !== undefined) updateFields.condition = payload.condition;
      if (payload.shelfLocation !== undefined) updateFields.shelf_location = payload.shelfLocation.trim();
      if (payload.isFeatured !== undefined) updateFields.is_featured = payload.isFeatured;
      if (payload.coverImage !== undefined) updateFields.cover_image = sanitizeImageUrl(payload.coverImage);

      if (payload.totalCopies !== undefined) {
        const nextTotal = Math.max(1, Math.min(Number(payload.totalCopies) || 1, 200));
        const { count } = await client
          .from('borrow_requests')
          .select('id', { count: 'exact', head: true })
          .eq('book_id', id)
          .in('status', ['approved', 'return_requested']);
        const checkedOut = count || 0;
        if (nextTotal < checkedOut) {
          throw new ApiError(
            `Total copies cannot be less than currently borrowed copies (${checkedOut}).`,
            400
          );
        }
        updateFields.total_copies = nextTotal;
        updateFields.available_copies = nextTotal - checkedOut;
      }

      const { data, error } = await client
        .from('books')
        .update(updateFields)
        .eq('id', id)
        .select('*')
        .single();

      if (error || !data) unwrapError(error, 'Failed to update book.');

      await client.from('activity_logs').insert({
        actor_id: userId,
        action: 'book_updated',
        entity_type: 'book',
        entity_id: id,
        summary: `Updated catalogue details for "${data.title}"`,
      });

      return { book: mapBook(data as Record<string, unknown>) };
    },

    delete: async (id: string): Promise<{ message: string }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();

      const { count } = await client
        .from('borrow_requests')
        .select('id', { count: 'exact', head: true })
        .eq('book_id', id)
        .in('status', ['approved', 'return_requested']);

      if ((count || 0) > 0) {
        throw new ApiError('Cannot delete a book that currently has active borrowed copies.', 400);
      }

      const { data: existing } = await client.from('books').select('title').eq('id', id).single();
      const { error } = await client.from('books').delete().eq('id', id);
      if (error) unwrapError(error, 'Failed to delete book.');

      await client.from('activity_logs').insert({
        actor_id: userId,
        action: 'book_deleted',
        entity_type: 'book',
        entity_id: id,
        summary: `Removed "${existing?.title || 'Book'}" from the library catalogue`,
      });

      return { message: 'Book removed from catalogue.' };
    },
  },

  donations: {
    submit: async (payload: {
      title: string;
      author: string;
      isbn: string;
      category: string;
      description: string;
      condition: string;
      coverImage?: string;
      copies: number;
      pickupPreference?: string;
    }): Promise<{ donation: Donation }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('submit_donation', {
        p_title: payload.title,
        p_author: payload.author,
        p_isbn: payload.isbn,
        p_category: payload.category,
        p_description: payload.description,
        p_condition: payload.condition,
        p_cover_image: sanitizeImageUrl(payload.coverImage),
        p_copies: payload.copies,
        p_pickup_preference: payload.pickupPreference || 'Drop off at Central Library Desk',
      });
      if (error || !data) unwrapError(error, 'Failed to submit donation.');
      return { donation: mapDonation(data as Record<string, unknown>) };
    },

    my: async (): Promise<{ donations: Donation[] }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();
      const { data, error } = await client
        .from('donations')
        .select('*, approved_book:books!approved_book_id(id, title, available_copies, total_copies)')
        .eq('donor_id', userId)
        .order('created_at', { ascending: false });
      if (error) unwrapError(error, 'Failed to load donations.');
      return { donations: (data || []).map((r) => mapDonation(r as Record<string, unknown>)) };
    },

    all: async (): Promise<{ donations: Donation[] }> => {
      const client = requireClient();
      const { data, error } = await client
        .from('donations')
        .select(
          '*, donor_profile:public_profiles!donor_id(id, name, role, institution), reviewed_by_profile:public_profiles!reviewed_by(id, name, role), approved_book:books!approved_book_id(id, title, available_copies, total_copies)'
        )
        .order('status', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) unwrapError(error, 'Failed to load donations queue.');
      return { donations: (data || []).map((r) => mapDonation(r as Record<string, unknown>)) };
    },

    review: async (
      id: string,
      decision: 'approved' | 'rejected',
      reviewNotes = ''
    ): Promise<{ donation: Donation }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('review_donation', {
        p_donation_id: id,
        p_decision: decision,
        p_review_notes: reviewNotes,
      });
      if (error || !data) unwrapError(error, 'Failed to review donation.');
      return { donation: mapDonation(data as Record<string, unknown>) };
    },
  },

  borrows: {
    request: async (bookId: string, requestNotes = ''): Promise<{ borrowRequest: BorrowRequest }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('create_borrow_request', {
        p_book_id: bookId,
        p_request_notes: requestNotes,
      });
      if (error || !data) unwrapError(error, 'Failed to request borrow.');
      return { borrowRequest: mapBorrow(data as Record<string, unknown>) };
    },

    my: async (): Promise<{ borrows: BorrowRequest[]; returns: ReturnRequest[] }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();
      await client.rpc('sync_due_date_notifications');

      const [borrowsRes, returnsRes] = await Promise.all([
        client
          .from('borrow_requests')
          .select('*, book:books(*)')
          .eq('borrower_id', userId)
          .order('created_at', { ascending: false }),
        client
          .from('return_requests')
          .select('*, book:books(*)')
          .eq('borrower_id', userId)
          .order('created_at', { ascending: false }),
      ]);

      if (borrowsRes.error) unwrapError(borrowsRes.error, 'Failed to load borrows.');
      if (returnsRes.error) unwrapError(returnsRes.error, 'Failed to load returns.');

      return {
        borrows: (borrowsRes.data || []).map((r) => mapBorrow(r as Record<string, unknown>)),
        returns: (returnsRes.data || []).map((r) => mapReturn(r as Record<string, unknown>)),
      };
    },

    all: async (): Promise<{ borrows: BorrowRequest[]; returns: ReturnRequest[] }> => {
      const client = requireClient();
      const [borrowsRes, returnsRes] = await Promise.all([
        client
          .from('borrow_requests')
          .select(
            '*, book:books(*), borrower_profile:public_profiles!borrower_id(id, name, role, institution), approved_by_profile:public_profiles!approved_by(id, name, role)'
          )
          .order('created_at', { ascending: false }),
        client
          .from('return_requests')
          .select('*, book:books(*), borrower_profile:public_profiles!borrower_id(id, name, role)')
          .order('created_at', { ascending: false }),
      ]);

      if (borrowsRes.error) unwrapError(borrowsRes.error, 'Failed to load borrow queue.');
      if (returnsRes.error) unwrapError(returnsRes.error, 'Failed to load return queue.');

      return {
        borrows: (borrowsRes.data || []).map((r) => mapBorrow(r as Record<string, unknown>)),
        returns: (returnsRes.data || []).map((r) => mapReturn(r as Record<string, unknown>)),
      };
    },

    review: async (
      id: string,
      decision: 'approved' | 'rejected',
      staffNotes = '',
      loanDays = 14
    ): Promise<{ borrowRequest: BorrowRequest }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('review_borrow_request', {
        p_borrow_id: id,
        p_decision: decision,
        p_staff_notes: staffNotes,
        p_loan_days: loanDays,
      });
      if (error || !data) unwrapError(error, 'Failed to review borrow request.');
      return { borrowRequest: mapBorrow(data as Record<string, unknown>) };
    },

    requestReturn: async (
      borrowId: string,
      conditionOnReturn: string,
      notes = ''
    ): Promise<{ returnRequest: ReturnRequest }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('request_book_return', {
        p_borrow_id: borrowId,
        p_condition_on_return: conditionOnReturn,
        p_notes: notes,
      });
      if (error || !data) unwrapError(error, 'Failed to request return.');
      return { returnRequest: mapReturn(data as Record<string, unknown>) };
    },

    confirmReturn: async (
      returnId: string,
      decision: 'confirmed' | 'rejected',
      staffNotes = ''
    ): Promise<{ returnRequest: ReturnRequest }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('confirm_book_return', {
        p_return_id: returnId,
        p_decision: decision,
        p_staff_notes: staffNotes,
      });
      if (error || !data) unwrapError(error, 'Failed to confirm return.');
      return { returnRequest: mapReturn(data as Record<string, unknown>) };
    },
  },

  exchanges: {
    listings: async (params?: {
      q?: string;
      category?: string;
      status?: string;
    }): Promise<{ listings: ExchangeListing[]; dbConnected: boolean }> => {
      const db = await ensureSupabaseInitialized();
      if (!db.connected) return { listings: [], dbConnected: false };

      const client = requireClient();
      let query = client
        .from('exchange_listings')
        .select('*, owner_profile:public_profiles!owner_id(id, name, institution, role)')
        .neq('status', 'removed')
        .order('status', { ascending: true })
        .order('created_at', { ascending: false })
        .limit(100);

      if (params?.status && ['available', 'pending_swap', 'completed'].includes(params.status)) {
        query = query.eq('status', params.status);
      }
      if (params?.category && params.category !== 'All') {
        query = query.eq('offered_category', params.category);
      }
      if (params?.q) {
        const clean = params.q.replace(/[%_,()]/g, '').trim();
        if (clean) {
          query = query.or(
            `offered_book_title.ilike.%${clean}%,offered_author.ilike.%${clean}%,wanted_book_title.ilike.%${clean}%,offered_isbn.ilike.%${clean}%`
          );
        }
      }

      const { data, error } = await query;
      if (error) unwrapError(error, 'Failed to load exchange listings.');
      return {
        listings: (data || []).map((r) => mapListing(r as Record<string, unknown>)),
        dbConnected: true,
      };
    },

    my: async () => {
      const client = requireClient();
      const userId = await getCurrentUserId();

      const [myListingsRes, incomingRes, outgoingRes] = await Promise.all([
        client
          .from('exchange_listings')
          .select('*, owner_profile:public_profiles!owner_id(id, name, institution, role)')
          .eq('owner_id', userId)
          .neq('status', 'removed')
          .order('created_at', { ascending: false }),
        client
          .from('exchange_requests')
          .select(
            '*, listing:exchange_listings(*), requester_profile:public_profiles!requester_id(id, name, institution)'
          )
          .eq('owner_id', userId)
          .order('created_at', { ascending: false }),
        client
          .from('exchange_requests')
          .select(
            '*, listing:exchange_listings(*), owner_profile:public_profiles!owner_id(id, name, institution)'
          )
          .eq('requester_id', userId)
          .order('created_at', { ascending: false }),
      ]);

      return {
        myListings: (myListingsRes.data || []).map((r) => mapListing(r as Record<string, unknown>)),
        incomingRequests: (incomingRes.data || []).map((r) => mapExchangeRequest(r as Record<string, unknown>)),
        outgoingRequests: (outgoingRes.data || []).map((r) => mapExchangeRequest(r as Record<string, unknown>)),
      };
    },

    createListing: async (payload: {
      offeredBookTitle: string;
      offeredAuthor: string;
      offeredIsbn?: string;
      offeredCategory: string;
      offeredCondition: string;
      offeredDescription: string;
      offeredCoverImage?: string;
      wantedBookTitle?: string;
      wantedCategory?: string;
      location?: string;
    }): Promise<{ listing: ExchangeListing }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();

      const { data, error } = await client
        .from('exchange_listings')
        .insert({
          owner_id: userId,
          offered_book_title: payload.offeredBookTitle.trim(),
          offered_author: payload.offeredAuthor.trim(),
          offered_isbn: (payload.offeredIsbn || '').trim(),
          offered_category: payload.offeredCategory.trim(),
          offered_condition: payload.offeredCondition || 'Good',
          offered_description: payload.offeredDescription.trim(),
          offered_cover_image: sanitizeImageUrl(payload.offeredCoverImage),
          wanted_book_title: (payload.wantedBookTitle || 'Open to any equivalent title').trim(),
          wanted_category: (payload.wantedCategory || 'Any Category').trim(),
          location: (payload.location || 'Central Library Exchange Desk').trim(),
          status: 'available',
        })
        .select('*, owner_profile:public_profiles!owner_id(id, name, institution, role)')
        .single();

      if (error || !data) unwrapError(error, 'Failed to create exchange listing.');

      await client.from('activity_logs').insert({
        actor_id: userId,
        action: 'exchange_listed',
        entity_type: 'exchange',
        entity_id: String(data.id),
        summary: `Listed "${data.offered_book_title}" for community book exchange`,
      });

      return { listing: mapListing(data as Record<string, unknown>) };
    },

    removeListing: async (id: string): Promise<{ message: string }> => {
      const client = requireClient();
      const { error } = await client
        .from('exchange_listings')
        .update({ status: 'removed' })
        .eq('id', id);
      if (error) unwrapError(error, 'Failed to remove exchange listing.');
      return { message: 'Exchange listing removed.' };
    },

    createRequest: async (payload: {
      listingId: string;
      proposedBookTitle: string;
      proposedAuthor: string;
      proposedIsbn?: string;
      proposedCondition: string;
      proposedNotes?: string;
    }): Promise<{ exchangeRequest: ExchangeRequest }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('create_exchange_request', {
        p_listing_id: payload.listingId,
        p_proposed_book_title: payload.proposedBookTitle,
        p_proposed_author: payload.proposedAuthor,
        p_proposed_isbn: payload.proposedIsbn || '',
        p_proposed_condition: payload.proposedCondition,
        p_proposed_notes: payload.proposedNotes || '',
      });
      if (error || !data) unwrapError(error, 'Failed to propose swap.');
      return { exchangeRequest: mapExchangeRequest(data as Record<string, unknown>) };
    },

    respondRequest: async (
      id: string,
      action: 'accepted' | 'rejected' | 'completed'
    ): Promise<{ exchangeRequest: ExchangeRequest }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('respond_exchange_request', {
        p_request_id: id,
        p_action: action,
      });
      if (error || !data) unwrapError(error, 'Failed to update exchange request.');
      return { exchangeRequest: mapExchangeRequest(data as Record<string, unknown>) };
    },
  },

  notifications: {
    list: async (): Promise<{ notifications: AppNotification[]; unreadCount: number }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();
      await client.rpc('sync_due_date_notifications');

      const { data, error } = await client
        .from('notifications')
        .select('*')
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) unwrapError(error, 'Failed to load notifications.');
      const notifications = (data || []).map((r) => mapNotification(r as Record<string, unknown>));
      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length,
      };
    },

    markRead: async (id: string): Promise<{ notification: AppNotification }> => {
      const client = requireClient();
      const { data, error } = await client
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) unwrapError(error, 'Failed to mark notification as read.');
      return { notification: mapNotification(data as Record<string, unknown>) };
    },

    markAllRead: async (): Promise<{ message: string }> => {
      const client = requireClient();
      const userId = await getCurrentUserId();
      const { error } = await client
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', userId)
        .eq('is_read', false);
      if (error) unwrapError(error, 'Failed to update notifications.');
      return { message: 'All notifications marked as read.' };
    },
  },

  admin: {
    overview: async () => {
      const client = requireClient();
      const [
        usersRes,
        booksRes,
        donationsRes,
        borrowsRes,
        returnsRes,
        listingsRes,
        exRequestsRes,
        logsRes,
      ] = await Promise.all([
        client.from('profiles').select('id', { count: 'exact', head: true }),
        client.from('books').select('id, category, total_copies, available_copies'),
        client.from('donations').select('id, status, created_at'),
        client.from('borrow_requests').select('id, status, due_date, created_at'),
        client.from('return_requests').select('id, status'),
        client.from('exchange_listings').select('id, status'),
        client.from('exchange_requests').select('id, status'),
        client
          .from('activity_logs')
          .select('*, actor_profile:public_profiles!actor_id(id, name, role)')
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      const booksRows = booksRes.data || [];
      const donationsRows = donationsRes.data || [];
      const borrowsRows = borrowsRes.data || [];
      const returnsRows = returnsRes.data || [];
      const listingsRows = listingsRes.data || [];
      const exReqRows = exRequestsRes.data || [];

      const totalCopies = booksRows.reduce((sum, b) => sum + Number(b.total_copies || 0), 0);
      const availableCopies = booksRows.reduce((sum, b) => sum + Number(b.available_copies || 0), 0);
      const now = new Date();

      const overdueBooks = borrowsRows.filter(
        (b) =>
          (b.status === 'approved' || b.status === 'return_requested') &&
          b.due_date &&
          new Date(String(b.due_date)) < now
      ).length;

      // Category breakdown
      const catMap = new Map<string, { _id: string; titles: number; copies: number; available: number }>();
      for (const b of booksRows) {
        const key = String(b.category || 'Other');
        const curr = catMap.get(key) || { _id: key, titles: 0, copies: 0, available: 0 };
        curr.titles += 1;
        curr.copies += Number(b.total_copies || 0);
        curr.available += Number(b.available_copies || 0);
        catMap.set(key, curr);
      }

      // Monthly activity for the last 6 months (real counts from Supabase)
      const monthlyActivity: { label: string; borrowings: number; donations: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const y = d.getFullYear();
        const m = d.getMonth();
        const label = d.toLocaleDateString('en-US', { month: 'short' });
        const borrowingsCount = borrowsRows.filter((b) => {
          const dt = new Date(String(b.created_at));
          return dt.getFullYear() === y && dt.getMonth() === m;
        }).length;
        const donationsCount = donationsRows.filter((don) => {
          const dt = new Date(String(don.created_at));
          return dt.getFullYear() === y && dt.getMonth() === m;
        }).length;
        monthlyActivity.push({ label, borrowings: borrowingsCount, donations: donationsCount });
      }

      return {
        metrics: {
          totalUsers: usersRes.count || 0,
          totalBooks: booksRows.length,
          totalCopies,
          availableCopies,
          totalDonations: donationsRows.length,
          pendingDonations: donationsRows.filter((d) => d.status === 'pending').length,
          pendingBorrows: borrowsRows.filter((b) => b.status === 'pending').length,
          pendingReturns: returnsRows.filter((r) => r.status === 'pending').length,
          activeBorrows: borrowsRows.filter(
            (b) => b.status === 'approved' || b.status === 'return_requested'
          ).length,
          overdueBooks,
          returnedBooks: borrowsRows.filter((b) => b.status === 'returned').length,
          openListings: listingsRows.filter(
            (l) => l.status === 'available' || l.status === 'pending_swap'
          ).length,
          completedExchanges: exReqRows.filter((r) => r.status === 'completed').length,
        },
        categoryBreakdown: Array.from(catMap.values()).sort((a, b) => b.titles - a.titles),
        monthlyActivity,
        recentLogs: (logsRes.data || []).map((r) => mapActivity(r as Record<string, unknown>)),
      };
    },

    users: async (): Promise<{ users: User[] }> => {
      const client = requireClient();
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) unwrapError(error, 'Failed to load members.');
      return { users: (data || []).map((r) => mapProfile(r as Record<string, unknown>)) };
    },

    updateUser: async (
      id: string,
      payload: { role?: UserRole; isActive?: boolean }
    ): Promise<{ user: User }> => {
      const client = requireClient();
      const actorId = await getCurrentUserId();
      const updates: Record<string, unknown> = {};
      if (payload.role !== undefined) updates.role = payload.role;
      if (payload.isActive !== undefined) updates.is_active = payload.isActive;

      const { data, error } = await client
        .from('profiles')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error || !data) unwrapError(error, 'Failed to update member.');

      await client.from('activity_logs').insert({
        actor_id: actorId,
        action: 'user_updated',
        entity_type: 'user',
        entity_id: id,
        summary: `Updated role/status for ${data.name} (${data.role}, ${data.is_active ? 'active' : 'suspended'})`,
      });

      return { user: mapProfile(data as Record<string, unknown>) };
    },

    exchanges: async () => {
      const client = requireClient();
      const [listingsRes, requestsRes] = await Promise.all([
        client
          .from('exchange_listings')
          .select('*, owner_profile:public_profiles!owner_id(id, name, role, institution)')
          .neq('status', 'removed')
          .order('created_at', { ascending: false }),
        client
          .from('exchange_requests')
          .select(
            '*, listing:exchange_listings(*), requester_profile:public_profiles!requester_id(id, name), owner_profile:public_profiles!owner_id(id, name)'
          )
          .order('created_at', { ascending: false }),
      ]);
      return {
        listings: (listingsRes.data || []).map((r) => mapListing(r as Record<string, unknown>)),
        requests: (requestsRes.data || []).map((r) => mapExchangeRequest(r as Record<string, unknown>)),
      };
    },

    populateStarter: async (): Promise<{ inserted: number; message: string }> => {
      const client = requireClient();
      const { data, error } = await client.rpc('populate_starter_books');
      if (error) unwrapError(error, 'Failed to populate starter books.');
      const inserted = Number(data ?? 0);
      return {
        inserted,
        message:
          inserted > 0
            ? `Added ${inserted} starter titles to Supabase.`
            : 'Starter titles are already present in the catalogue.',
      };
    },
  },
};
