import LogoutBtn from "@/components/logout_btn";
import { getUserProfile } from "@utils/supabase/api/user";
import { createClient } from "@utils/supabase/server";
import Link from "next/link";
import HomeBtn from "./home_btn";
import { MdsAvatar } from "@maggioli-design-system/magma-react";

export default async function ControlBar() {
  const client = await createClient();

  const { data: user } = await getUserProfile(client);

  return (
    // TODO modificare nuovamente in justify-between quando e SE si rimetterà il menù laterale
    <div className="flex items-center justify-between bg-surface-raised px-400 py-250 shadow-md-sharp">
      <HomeBtn />
      {/* <mds-icon name="mi/outline/menu" class="cursor-pointer"></mds-icon> */}
      <div className="flex items-center gap-x-400">
        <LogoutBtn />
        <Link href={"/dashboard/account"}>
          <MdsAvatar
            src={user?.avatar_url ?? ""}
            initials={user?.full_name?.substring(0, 1)}
            className="cursor-pointer"
          />
        </Link>
      </div>
    </div>
  );
}
