'use client'
import { createClient } from "@/utils/supabase/client";
import { redirect } from "next/navigation";
import React from "react";
import { Button } from "./ui/button";

export default function Signinwithgoogle() {
    const handleSignin = async()=>{

        const supabase =  createClient()
        const { data, error } = await supabase.auth.signInWithOAuth({
        provider:("google"),
        options: {
            redirectTo: `${process.env.SITE_URL}/auth/callback?next=/dashboard`,
        },
        })
    
        if (data.url) {
        redirect(data.url) // use the redirect API for your server framework
        }
        if(error){
            console.log(error.message)
        }
    }
  return <div>
    <Button onClick={handleSignin}>sign in with google</Button>
  </div>;
}
