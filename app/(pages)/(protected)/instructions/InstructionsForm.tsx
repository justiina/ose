"use client";

import { createClient } from "@/utils/supabase/client";
import { useState } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import { GoBell, GoBellFill } from "react-icons/go";

const InstructionsForm: React.FC = () => {
  const [supabase] = useState(() => createClient());

  const goToFileUrl = async (bucket: string, path: string) => {
    const newTab = window.open("", "_blank");

    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(path, 60 * 60 * 24 * 7); // url expires in 7 days
      if (error || !data) {
        newTab?.close();
        toast.error("Jotain meni vikaan!\nYritä myöhemmin uudestaan.", {
          id: "urlError",
        });
        return;
      }
      if (newTab) {
        newTab.location.href = data.signedUrl;
      } else {
        toast.error("Linkin avaaminen epäonnistui.");
      }
    } catch {
      newTab?.close();
      toast.error("Jotain meni vikaan!\nYritä myöhemmin uudestaan.", {
        id: "urlError",
      });
    }
  };

  return (
    <div className="container max-w-screen-md p-8 lg:p-16">
      <h1 className="mb-4">Ohjeet ja tiedostot</h1>
      <div>
        <p className="mb-4 text-base">
          Alla olevien linkkien kautta pääset tarkastelemaan OSEn käsikirjaa ja
          muita hyödyllisiä tiedostoja.{" "}
          <GoBellFill className="inline align-middle text-orange text-xl mr-1" />
          -kuvake nimen vieressä tarkoittaa, että linkin sisältö avautuu vain
          hälytysryhmän jäsenille.
        </p>
        <p className="mb-4"></p>
      </div>
      <div>
        <h2 className="text-blue mb-2">Yleiset ohjeet</h2>
        <section className="grid gap-2 ml-4 mb-4">
          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() => goToFileUrl("ohjeet", "osen_kasikirja.pdf")}
          >
            OSEn käsikirja
          </button>

          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() => goToFileUrl("ohjeet", "osen_saannot.pdf")}
          >
            OSEn säännöt
          </button>
          <Link
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            href="https://www.thinglink.com/scene/2077653133068075876"
            target="_blank"
            rel="noopener noreferrer"
          >
            OSEn koulutuspolku
          </Link>
          <Link
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            href="/instructions/annualmeetings"
          >
            Vuosikokouspöytäkirjat
          </Link>
          <Link
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            href="/instructions/points"
          >
            Talkoopisteet
          </Link>
        </section>
      </div>

      <div>
        <h2 className="text-blue mb-2">Hälytreenit</h2>
        <section className="grid gap-2 ml-4 mb-4">
          <Link
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            href="/calloutgroup/trainings"
          >
            Hälytreenilista
          </Link>
          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() => goToFileUrl("ohjeet", "halytreenin_kutsu.docx")}
          >
            Hälytreenin kutsupohja
          </button>

          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() =>
              goToFileUrl("ohjeet", "halytreenin_raporttipohja.docx")
            }
          >
            Hälytreeniraportti
          </button>

          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() =>
              goToFileUrl("ohjeet", "suunnistusnayttoraportti.docx")
            }
          >
            Suunnistusnäyttöraportti
          </button>
        </section>
      </div>

      <div>
        <h2 className="text-blue mb-2">Hälytysryhmä</h2>
        <section className="grid gap-2 ml-4 mb-4">
          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() => goToFileUrl("ohjeet", "halytysryhma_hakemus.pdf")}
          >
            Hälytysryhmähakemus
          </button>

          <Link
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            href="/calloutgroup/board"
          >
            Hälytysryhmän kokouspöytäkirjat
            <GoBellFill className="inline align-middle text-orange text-xl ml-1" />
          </Link>

          <Link
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            href="/calloutgroup/participation"
          >
            Hälytyksiin osallistuminen
            <GoBellFill className="inline align-middle text-orange text-xl ml-1" />
          </Link>
          <Link
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            href="/calloutgroup/virtaplanning"
          >
            Virtatyöryhmät
            <GoBellFill className="inline align-middle text-orange text-xl ml-1" />
          </Link>
        </section>
      </div>

      <div>
        <h2 className="text-blue mb-2">Harjoitusvirta</h2>
        <section className="grid gap-2 ml-4 mb-4">
          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() => goToFileUrl("ohjeet", "harkkavirta_arviointi.pdf")}
          >
            Harjoitusvirran arviointilomake
          </button>

          <button
            className="text-left bg-white hover:bg-greylight p-2 rounded-lg"
            onClick={() =>
              goToFileUrl("ohjeet", "harkkavirta_etsinnan_dokumentointi.pdf")
            }
          >
            Etsinnän dokumentointi
          </button>
        </section>
      </div>
    </div>
  );
};

export default InstructionsForm;
