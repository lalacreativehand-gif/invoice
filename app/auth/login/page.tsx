
import Signinwithgoogle from "@/components/signinwithgoogle";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import React from "react";

export default async function page() {

  const supabase = await createClient()
  const {data, error} =  await supabase.auth.getUser()
  if(!error && data){
    redirect('/dashboard')
  }

  return <div>
    <Signinwithgoogle/>
  </div>;
}
