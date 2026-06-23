'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { label: 'Rankings', href: '/rankings' },
  { label: 'Players',  href: '/players' },
  { label: 'Matches',  href: '/matches' },
  { label: 'Doubles',  href: '/doubles' },
  { label: 'Ask',      href: '/ask' },
]

export default function TabNav() {
  const pathname = usePathname()

  return (
    <nav className="border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-6xl mx-auto px-4 flex gap-1">
        {TABS.map((tab) => {
          const active = pathname.startsWith(tab.href)
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={[
                'px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                active
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200',
              ].join(' ')}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
