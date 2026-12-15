import { LazyPage } from "@adminui-dev/antd-layout"
import { createBrowserRouter,redirect } from "react-router"

const DashboardLayout = LazyPage(()=>import("@/layouts"))
const LoginPage = LazyPage(()=>import("@/pages/login"))
const WelcomePage = LazyPage(()=>import("@/pages/welcome"))
const NotFound = LazyPage(()=>import("@/pages/404"))
/**
 * global router data
 * standard react-router solution
 * reference: https://reactrouter.com/start/data/routing
 *  
 */
const routers = createBrowserRouter(
    [
       {path:"/",Component:DashboardLayout, children:[
        {index:true,loader:()=>redirect("/welcome")},
        {path:"welcome",Component:WelcomePage},        
       ]},
       { path:"/login",Component:LoginPage },
       { path:"*",Component:NotFound }
    ]
)

export { routers }

