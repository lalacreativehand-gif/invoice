import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 w-screen h-screen justify-center items-center">
      <Button asChild>
        <Link href={'/auth/login'}>login</Link>
      </Button>
    </div>
  );
}
