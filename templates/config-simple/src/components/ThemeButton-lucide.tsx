import { Button } from "antd"
import { Sun,Moon,SunMoon } from "lucide-react"
import { useConfigAction, useConfigState, type Theme } from "@adminui-dev/antd-layout"

/**
 * header toolbar button - demo
 * To maintain a consistent style, it is recommended to use antd's button component
 * @returns
 */
function ThemeButton(){
    const { layoutConfig } = useConfigState()
    const { setLayoutConfig } = useConfigAction()
    let icon = <SunMoon size={16} />
    let t:Theme = "system"
    switch(layoutConfig.theme){
        case "light":
            icon = <Sun size={16} />
            t = "dark"
            break
        case "dark":
            icon = <Moon size={16} />
            t = "system"
            break
        default:
            t= "light"
            break
    }

    return(
        <Button title={t} type="text" icon={icon} onClick={()=>{setLayoutConfig({...layoutConfig,theme:t})}}></Button>
    )
}


export {ThemeButton}
