import React from 'react'
import { ToastContainer } from 'react-toastify'

const ToastProvider = ({children}) => {
  return (
    <>
      <ToastContainer>
        {children}
      </ToastContainer>
    </>
  )
}

export default ToastProvider
