import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookCoverProps {
  src?: string;
  title: string;
  author: string;
  category?: string;
  className?: string;
}

export function BookCover({ src, title, author, category, className = '' }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-light-surface-container-low ${className}`}>
        <img
          src={src}
          alt={`Cover of ${title} by ${author}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-light-primary p-5 text-light-on-primary ${className}`}
    >
      <div className="absolute inset-y-0 left-0 w-2.5 bg-light-primary-container" aria-hidden="true" />
      <div className="pl-2 flex items-center justify-between text-[11px] font-label text-light-secondary-container">
        <span className="truncate max-w-[80%]">{category || 'Public Library'}</span>
        <BookOpen className="w-3.5 h-3.5 shrink-0" />
      </div>
      <div className="pl-2 my-auto py-3">
        <div className="w-8 h-0.5 bg-light-secondary mb-3" />
        <p className="font-headline text-title-md text-light-on-primary line-clamp-3">
          {title}
        </p>
      </div>
      <div className="pl-2 border-t border-light-on-primary/15 pt-2.5">
        <p className="font-body text-body-sm text-light-on-primary-container truncate">{author}</p>
      </div>
    </div>
  );
}
