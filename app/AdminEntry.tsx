"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { LoginForm } from "./admin/login/LoginForm";

/** 첫 화면의 운영진 줄: 누르면 비밀번호 입력이 펼쳐진다 */
export function AdminEntry() {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-separator">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 py-4 text-left"
      >
        <Icon name="lock" size={20} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-heading">운영진</span>
          <span className="type-support text-muted">정모 진행, 팀 구성, 점수 입력을 해요</span>
        </span>
        <Icon name="chevronRight" className={`text-faint transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <div className="pt-2 pb-5">
          <LoginForm />
        </div>
      )}
    </div>
  );
}
