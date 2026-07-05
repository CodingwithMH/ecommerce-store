import { RouterProvider } from "react-router-dom"
import router from "./routes/router"
import { useDispatch } from "react-redux"
import { useEffect } from "react";
import { checkAuth } from "./store/user/userSlice";

function App() {
  const dispatch = useDispatch();
  useEffect(()=>{
    dispatch(checkAuth());
  },[])
  return (
    <>
      <RouterProvider router={router} />
    </>
  )
}

export default App
