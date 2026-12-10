"use client";

import { useState } from "react";

export function PasswordInput() {
  const [lihat, setLihat] = useState(false);

  return (
    <div className="form-group mb-16">
      <label className="form-label" htmlFor="password">
        Password
      </label>
      <div className="password-field">
        <input
          className="form-control"
          id="password"
          name="password"
          type={lihat ? "text" : "password"}
          autoComplete="current-password"
          required
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={lihat ? "Sembunyikan password" : "Lihat password"}
          aria-pressed={lihat}
          onClick={() => setLihat((nilai) => !nilai)}
        >
          {lihat ? "Sembunyikan" : "Lihat"}
        </button>
      </div>
    </div>
  );
}
