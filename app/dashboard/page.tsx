
import Signout from "@/components/signout";
import TableInvoice from "@/components/table";
import { Avatar } from "@/components/ui/avatar";
import { createClient } from "@/utils/supabase/server";
import { AvatarImage } from "@radix-ui/react-avatar";
import { redirect } from "next/navigation";
import React from "react";

export default async function page() {

  const supabase = await createClient()
  
  const {data : userData, error} =  await supabase.auth.getUser()
  if(error || !userData.user){
    redirect('/auth/login')
  }


  return <div>
    <div className="flex flex-row justify-between items-center border border-b p-4">
      <div className="flex flex-row items-center gap-4">
        <Avatar className="w-12 h-12 border-2 border-muted-foreground/20 shadow-sm hover:scale-105 transition-transform duration-200">
        <AvatarImage
        src={userData.user.user_metadata.avatar_url}
        />
      </Avatar>
      Hi {userData.user.user_metadata.name}, You are most welcome
      </div>
      <Signout/>
    </div>
    <main className="">
      <TableInvoice/>
    </main>
  </div>;
}
