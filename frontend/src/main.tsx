import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import AdminPage from './pages/AdminPage'
import LoginPage from './pages/LoginPage'
import './styles.css'

const ruta = window.location.pathname
const Page = ruta === '/login' ? LoginPage : ruta.startsWith('/administracion') ? AdminPage : App

createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>)
