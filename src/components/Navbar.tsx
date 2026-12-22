import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from "@/components/ui/button"
import { Moon, Sun, Menu, X } from "lucide-react"
import { useTheme } from './theme-provider'
import { useAuth } from '@/AuthContext'
import { KiteMark } from '@/components/KiteMark'
import { t } from '@/lib/theme'

const navItems = [
  { to: "/portfolio", label: "US portfolio" },
  { to: "/portfolioindia", label: "India portfolio" },
  { to: "/buy", label: "Buy" },
  { to: "/sell", label: "Sell" },
  { to: "/history", label: "History" },
  { to: "/quote", label: "Quote" },
  { to: "/profile", label: "Profile" },
]

const outlineBtn = "h-11 border-[#0F2238] bg-white font-semibold text-[#0F2238] hover:bg-[#0F2238] hover:text-white"

const Navbar = () => {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const { isAuthenticated, logout } = useAuth()

  if (location.pathname === '/') return null

  const handleLogOut = () => {
    setIsOpen(false)
    logout()
    navigate('/')
  }

  const NavLink = ({ to, label, mobile }: { to: string; label: string; mobile?: boolean }) => {
    const active = location.pathname === to
    return (
      <Link
        to={to}
        aria-current={active ? "page" : undefined}
        onClick={() => setIsOpen(false)}
        className={`flex min-h-11 items-center px-3 text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${
          active ? "font-semibold" : "font-medium text-[#546A82] hover:text-[#0F2238]"
        } ${mobile ? "border-l-4 " + (active ? "border-[#FFC83D]" : "border-transparent") : "border-b-4 " + (active ? "border-[#FFC83D]" : "border-transparent")}`}
      >
        {label}
      </Link>
    )
  }

  const ThemeToggle = () => (
    <Button variant="ghost" size="icon" onClick={toggleTheme} className="h-11 w-11" aria-label="Toggle theme">
      {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
    </Button>
  )

  const authButtons = (
    <div className="flex gap-2">
      <Link to="/login"><Button className={outlineBtn} variant="outline">Sign in</Button></Link>
      <Link to="/register"><Button className={`h-11 ${t.primary}`}>Sign up</Button></Link>
    </div>
  )

  return (
    <nav className={`relative z-50 border-b border-[#0F2238] ${t.page}`} aria-label="Main">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-4 px-4 md:px-8">
        <Link to="/" className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238]">
          <KiteMark />
          <span className={`${t.display} text-xl font-extrabold`}>LiteKite</span>
        </Link>

        {/* Wide screens */}
        <div className="hidden items-center gap-1 lg:flex">
          {isAuthenticated ? (
            <>
              {navItems.map((i) => <NavLink key={i.to} {...i} />)}
              <ThemeToggle />
              <Button variant="outline" className={`ml-2 ${outlineBtn}`} onClick={handleLogOut}>Log out</Button>
            </>
          ) : authButtons}
        </div>

        {/* Narrow screens */}
        <Button variant="ghost" size="icon" className="h-11 w-11 lg:hidden"
          onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? "Close menu" : "Open menu"} aria-expanded={isOpen}>
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </Button>
      </div>

      {isOpen && (
        <div className={`absolute inset-x-0 top-full border-b border-[#0F2238] px-4 pb-4 pt-2 lg:hidden ${t.page}`}>
          {isAuthenticated ? (
            <div className="flex flex-col">
              {navItems.map((i) => <NavLink key={i.to} {...i} mobile />)}
              <div className="mt-3 flex gap-2">
                <Button variant="outline" className={`flex-1 ${outlineBtn}`} onClick={handleLogOut}>Log out</Button>
                <ThemeToggle />
              </div>
            </div>
          ) : authButtons}
        </div>
      )}
    </nav>
  )
}

export default Navbar
