import React from 'react';
import { Bookmark } from 'lucide-react';

interface FollowGroupButtonProps {
  isFollowing: boolean;
  onClick: (e: React.MouseEvent) => void;
  label?: string;
  followingLabel?: string;
  variant?: 'light' | 'dark' | 'compact';
  title?: string;
}

export const FollowGroupButton: React.FC<FollowGroupButtonProps> = ({
  isFollowing,
  onClick,
  label = 'Follow',
  followingLabel = 'Following',
  variant = 'light',
  title
}) => {
  if (variant === 'dark') {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title || (isFollowing ? 'Click to unfollow notifications for this group' : 'Follow notifications for this group (saved in cookies)')}
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
          isFollowing
            ? 'bg-[#eff6ff] border-[#38bdf8] text-[#003764] shadow-sm'
            : 'bg-white/12 hover:bg-white/20 border-white/25 text-white'
        }`}
      >
        <Bookmark
          className={`w-3.5 h-3.5 ${isFollowing ? 'fill-[#0066b2] text-[#0066b2]' : 'text-[#38bdf8]'}`}
        />
        <span>{isFollowing ? followingLabel : label}</span>
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title || (isFollowing ? 'Unfollow notifications for this group' : 'Follow notifications for this group')}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[11px] border transition-all cursor-pointer shrink-0 ${
          isFollowing
            ? 'bg-[#eff6ff] border-[#3b82f6] text-[#1d4ed8] font-semibold'
            : 'bg-white border-[#dbe2ea] text-[#475569] hover:border-[#0066b2] hover:text-[#0066b2] hover:bg-[#f0f7ff] font-medium'
        }`}
      >
        <Bookmark className={`w-3 h-3 ${isFollowing ? 'fill-[#2563eb] text-[#2563eb]' : ''}`} />
        <span>{isFollowing ? followingLabel : label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      title={title || (isFollowing ? 'Click to unfollow notifications for this group' : 'Follow notifications for this group (saved in cookies)')}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[0.78rem] border transition-all cursor-pointer ${
        isFollowing
          ? 'bg-[#eff6ff] border-[#3b82f6] text-[#1d4ed8] font-semibold shadow-[0_1px_2px_rgba(37,99,235,0.12)]'
          : 'bg-white border-[#dbe2ea] text-[#475569] hover:border-[#0066b2] hover:text-[#0066b2] hover:bg-[#f0f7ff] font-medium'
      }`}
    >
      <Bookmark className={`w-3.5 h-3.5 ${isFollowing ? 'fill-[#2563eb] text-[#2563eb]' : ''}`} />
      <span>{isFollowing ? followingLabel : label}</span>
    </button>
  );
};
