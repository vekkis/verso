import React from "react";
import Link from "next/link";
import {
  BookOpen,
  LogIn,
  ShieldCheck,
  Sprout,
  ThermometerSun,
} from "lucide-react";
import styles from "./LandingPage.module.css";

export function LandingPage({ needsSetup }: { needsSetup: boolean }) {
  return (
    <div className={styles.wrapper}>
      <section className={styles.hero}>
        <div className={styles.brandRow}>
          <img
            src="/icons/icon.svg"
            alt="Verso"
            width={40}
            height={40}
            style={{ borderRadius: 12 }}
          />
          <span className={styles.brandName}>Verso</span>
        </div>

        <h1 className={styles.headline}>
          Kotipuutarhan kasvupäiväkirja &amp; kasvatusteltan anturit.
        </h1>

        <p className={styles.lead}>
          Pidä kirjaa chileistä, kurkuista, tomaateista ja taimien kasvusta
          omalla puutarhasivullasi. Liitä kasvatusteltan ESP32- tai Raspberry Pi
          -anturit ja jaa puutarhasi halutessasi suoran osoitteen kautta.
        </p>

        <div className={styles.ctaRow}>
          {needsSetup ? (
            <Link href="/asennus" className="btn btn-primary">
              <ShieldCheck size={17} />
              <span>Aloita käyttöönotto</span>
            </Link>
          ) : (
            <Link href="/kirjaudu" className="btn btn-primary">
              <LogIn size={17} />
              <span>Kirjaudu sisään</span>
            </Link>
          )}
          <Link href="/lajikkeet" className="btn btn-secondary">
            <BookOpen size={17} />
            <span>Selaa lajikekirjastoa</span>
          </Link>
        </div>

        <div className={styles.urlHint}>
          <span>Julkiset puutarhat avautuvat suoraan osoitteella</span>
          <span className="font-mono" style={{ color: "var(--primary)", fontWeight: 600 }}>
            /käyttäjänimi
          </span>
        </div>
      </section>

      <section className={styles.features} aria-label="Ominaisuudet">
        <article className={styles.featureCard}>
          <span className={styles.iconBox}>
            <Sprout size={20} />
          </span>
          <h3>Oma puutarhasivu</h3>
          <p className={styles.featureText}>
            Jokaisella käyttäjällä on oma osoite, kasvikohtaiset sivut,
            kuvagalleriat, ennen/jälkeen-vertailu ja tulostettavat QR-ruukkutarrat.
          </p>
        </article>

        <article className={styles.featureCard}>
          <span className={styles.iconBox}>
            <BookOpen size={20} />
          </span>
          <h3>Maksuton lajikekirjasto</h3>
          <p className={styles.featureText}>
            Valmiit hoito- ja idätysohjeet kotipuutarhan suosikeille sekä haku
            avoimista lähteistä (Wikipedia, Wikidata, GBIF) ilman API-avaimia.
          </p>
        </article>

        <article className={styles.featureCard}>
          <span className={styles.iconBox}>
            <ThermometerSun size={20} />
          </span>
          <h3>Teltta &amp; IoT-käppyrät</h3>
          <p className={styles.featureText}>
            Lämpötila, ilmankosteus, maankosteus ja automaattinen VPD-laskenta
            suoraan ESP32- ja Raspberry Pi -laitteilta HTTP:llä tai MQTT:llä.
          </p>
        </article>
      </section>
    </div>
  );
}
