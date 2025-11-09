'use client'
import { redirect } from "next/navigation";
import { Button } from "./ui/button";
import { createClient } from "@/utils/supabase/client";

export default function Signout() {
    const handlesignout = ()=>{
        const supabase =  createClient()
        supabase.auth.signOut()
        redirect('/auth/login')
    }


  return <div><Button onClick={handlesignout}>signout</Button></div>;
}
