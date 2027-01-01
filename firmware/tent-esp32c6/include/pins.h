#pragma once

// ============================================================================
// Waveshare ESP32-C6-Pico (WS-26845) kytkentäpinnit
// ============================================================================
//
// I2C-väylä (SHTC3 + BH1750 ketjutettuna STEMMA QT / Qwiic -kaapelilla):
// - Waveshare ESP32-C6-Pico käyttää GPIO22 (SDA) ja GPIO23 (SCL) -pinnejä
//   myös sisäiselle TCA9554PWR-piirille (0x20), ja niissä on valmiit pull-upit.
// - SHTC3 (0x70) ja BH1750 (0x23) toimivat samassa väylässä ilman ristiriitaa.
constexpr int PIN_I2C_SDA = 22;
constexpr int PIN_I2C_SCL = 23;
constexpr uint8_t BH1750_I2C_ADDR = 0x23;  // 0x5C jos ADDR-pinni kytketty VCC:hen

// Kapasitiiviset maankosteusanturit (CAP-SHYG) — SYÖTÄ 3.3V (EI 5V!):
// ESP32-C6:n ADC1-kanavat ovat GPIO0..GPIO6.
constexpr int PIN_SOIL_1 = 0;  // ADC1_CH0 -> soil_moisture_1
constexpr int PIN_SOIL_2 = 1;  // ADC1_CH1 -> soil_moisture_2

// Aseta falseksi, jos et ole vielä kytkenyt kyseistä maankosteusanturia
// (muuten kelluva ADC-pinni lähettää satunnaisia lukuja).
constexpr bool ENABLE_SOIL_1 = true;
constexpr bool ENABLE_SOIL_2 = true;
