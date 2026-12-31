import React, { useState, useEffect, createContext, useContext } from 'react'
import { Outlet, Link, NavLink, useLocation } from 'react-router-dom'
import { GraduationCap, Menu, X, Sun, Moon, Mail, Phone, MapPin } from 'lucide-react'
import { SITE_INFO } from '@/pages/public/landingData'
import '@/pages/public/landing.css'

const LandingThemeContext = createContext({ theme: 'light', toggleTheme: () => {} })

export const useLandingTheme = () => useContext(LandingThemeContext)

const NAV_LINKS = [
  { label: 'Courses', to: '/courses' },
  { label: 'Results', to: '/results' },
  { label: 'Faculty', to: '/faculty' },
  { label: 'Student Portal', to: '/auth/login' },
  { label: 'Why Us', to: '/why-us' },
  { label: 'Contact', to: '/contact' },
]

export const PublicLayout = () => {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('landing_theme') === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light'
      try {
        localStorage.setItem('landing_theme', next)
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  useEffect(() => {
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <LandingThemeContext.Provider value={{ theme, toggleTheme }}>
      <div
        className="landing-root flex flex-col font-sans antialiased"
        data-landing-theme={theme}
        style={{ backgroundColor: 'var(--l-bg)', color: 'var(--l-text)' }}
      >
        {/* Top Navigation Bar */}
        <header
          className="sticky top-0 z-50 transition-all duration-200"
          style={{
            backgroundColor: 'var(--l-header-bg)',
            borderBottom: '1px solid var(--l-header-border)',
            backdropFilter: 'blur(12px)',
            boxShadow: scrolled ? '0 6px 24px -10px rgba(15, 23, 42, 0.12)' : 'none',
          }}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
              <div
                className="h-10 w-10 rounded-xl flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105"
                style={{
                  background: theme === 'light' ? '#143666' : '#F4B400',
                  color: theme === 'light' ? '#F4B400' : '#061826',
                }}
              >
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span
                  className="block text-[15px] font-extrabold tracking-tight"
                  style={{ color: 'var(--l-text)' }}
                >
                  {SITE_INFO.brandName}
                </span>
                <span
                  className="hidden sm:block text-[10px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--l-text-muted)' }}
                >
                  Academic Excellence
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-6">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="text-[13px] font-semibold transition-colors whitespace-nowrap"
                  style={({ isActive }) => ({
                    color: isActive ? 'var(--l-accent-ink)' : 'var(--l-text-secondary)',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {/* Actions */}
            <div className="hidden sm:flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'light' ? 'Switch to dark navy theme' : 'Switch to light theme'}
                title={theme === 'light' ? 'Dark Navy Theme' : 'Light Theme'}
                className="h-9 w-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--l-surface-muted)',
                  border: '1px solid var(--l-border)',
                  color: 'var(--l-text-secondary)',
                }}
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-[#F4B400]" />}
              </button>

              <Link
                to="/auth/login"
                className="h-9 px-4 rounded-lg text-[13px] font-semibold flex items-center justify-center transition-colors whitespace-nowrap"
                style={{
                  border: '1px solid var(--l-border-strong)',
                  color: 'var(--l-text)',
                  backgroundColor: 'transparent',
                }}
              >
                Login
              </Link>

              <Link
                to="/contact"
                className="l-btn-accent h-9 px-4 rounded-lg text-[13px] flex items-center justify-center whitespace-nowrap shadow-sm"
              >
                Book Free Demo
              </Link>
            </div>

            {/* Mobile Controls */}
            <div className="flex sm:hidden items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--l-surface-muted)',
                  border: '1px solid var(--l-border)',
                  color: 'var(--l-text-secondary)',
                }}
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-[#F4B400]" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="Toggle menu"
                className="h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--l-surface-muted)',
                  border: '1px solid var(--l-border)',
                  color: 'var(--l-text)',
                }}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileOpen && (
            <div
              className="lg:hidden px-5 pb-5 pt-2 space-y-2"
              style={{
                backgroundColor: 'var(--l-surface)',
                borderTop: '1px solid var(--l-border)',
              }}
            >
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="block py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors"
                  style={({ isActive }) => ({
                    color: isActive ? 'var(--l-accent-ink)' : 'var(--l-text-secondary)',
                    backgroundColor: isActive ? 'var(--l-accent-soft)' : 'transparent',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-3 flex flex-col gap-2 sm:hidden" style={{ borderTop: '1px solid var(--l-border)' }}>
                <Link
                  to="/auth/login"
                  className="h-10 rounded-lg text-sm font-semibold flex items-center justify-center"
                  style={{ border: '1px solid var(--l-border-strong)', color: 'var(--l-text)' }}
                >
                  Login
                </Link>
                <Link
                  to="/contact"
                  className="l-btn-accent h-10 rounded-lg text-sm flex items-center justify-center"
                >
                  Book Free Demo
                </Link>
              </div>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1">
          <Outlet />
        </main>

        {/* Dark Navy Footer (matches reference screenshot in both themes) */}
        <footer style={{ backgroundColor: 'var(--l-footer-bg)', color: '#E2E8F0' }}>
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
              {/* Brand Col */}
              <div className="lg:col-span-1 space-y-4">
                <Link to="/" className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-[#F4B400] text-[#061826] flex items-center justify-center">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <span className="text-base font-extrabold tracking-tight text-white">
                    {SITE_INFO.brandName}
                  </span>
                </Link>
                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  {SITE_INFO.tagline}
                </p>
              </div>

              {/* Quick Links */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Quick Links</h4>
                <ul className="space-y-2.5 text-xs text-[#94A3B8]">
                  <li><Link to="/" className="hover:text-[#F4B400] transition-colors">Home</Link></li>
                  <li><Link to="/courses" className="hover:text-[#F4B400] transition-colors">Courses</Link></li>
                  <li><Link to="/results" className="hover:text-[#F4B400] transition-colors">Results</Link></li>
                  <li><Link to="/why-us" className="hover:text-[#F4B400] transition-colors">Why Choose Us</Link></li>
                </ul>
              </div>

              {/* Courses */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Programs</h4>
                <ul className="space-y-2.5 text-xs text-[#94A3B8]">
                  <li><Link to="/courses?category=Foundation+%28Class+8%E2%80%9310%29" className="hover:text-[#F4B400] transition-colors">Foundation (8–10)</Link></li>
                  <li><Link to="/courses?category=Engineering+Prep" className="hover:text-[#F4B400] transition-colors">Engineering Prep</Link></li>
                  <li><Link to="/courses?category=Medical+Prep" className="hover:text-[#F4B400] transition-colors">Medical Prep</Link></li>
                  <li><Link to="/courses?category=Board+Prep+%28Class+11%E2%80%9312%29" className="hover:text-[#F4B400] transition-colors">Board Prep (11–12)</Link></li>
                </ul>
              </div>

              {/* Portal */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Student Portal</h4>
                <ul className="space-y-2.5 text-xs text-[#94A3B8]">
                  <li><Link to="/auth/login" className="hover:text-[#F4B400] transition-colors">Portal Login</Link></li>
                  <li><Link to="/auth/signup" className="hover:text-[#F4B400] transition-colors">Sign Up</Link></li>
                  <li><Link to="/faculty" className="hover:text-[#F4B400] transition-colors">Our Faculty</Link></li>
                  <li><Link to="/contact" className="hover:text-[#F4B400] transition-colors">Book Free Demo</Link></li>
                </ul>
              </div>

              {/* Contact Info */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Contact Info</h4>
                <ul className="space-y-3 text-xs text-[#94A3B8]">
                  <li className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#F4B400] shrink-0 mt-0.5" />
                    <span>{SITE_INFO.address}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#F4B400] shrink-0" />
                    <span>{SITE_INFO.phonePrimary}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#F4B400] shrink-0" />
                    <span>{SITE_INFO.email}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div
              className="mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#7F94AA]"
              style={{ borderTop: '1px solid var(--l-footer-border)' }}
            >
              <span>© {new Date().getFullYear()} {SITE_INFO.brandName}. All rights reserved.</span>
              <div className="flex items-center gap-5">
                <Link to="/contact" className="hover:text-white transition-colors">Admissions Policy</Link>
                <Link to="/why-us" className="hover:text-white transition-colors">About Academy</Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </LandingThemeContext.Provider>
  )
}
