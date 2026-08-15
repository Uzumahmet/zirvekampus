import admin from 'firebase-admin';

// Firebase Admin başlat
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: 'ideora-2026',
    clientEmail: 'firebase-adminsdk-fbsvc@ideora-2026.iam.gserviceaccount.com',
    privateKey: "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDHM7NA4MJC5SA1\n84TzKRlnUi29hGg5yguL1SJM8jAFqycmcx4Awx2KlFTdF+WTtdkXm56SfUv1dtpX\ngXurTOUdmisD1gZWK2QjffF5qQ/PDbVuV4rEgdwCSObk1lDRRVCuFD4+J/dOCSCJ\nN/anb3WSUVRqzk6ah2ZxAkOrJmhUre245QYSAUpSebfWWwWF9IwQSRkH1S/7vOpG\nk5tWKXnG6G+8vBhWuOW+bfa7YwE/Vi8R3xfQYhSPnyN2+yny7a7av/V+MTN3WAif\nd8Tw800J9UVQpgsECZsmHzgsMdnzFo7qFwF3BJZzPeyYjPGtQojCk7qIr8PvMB13\ns75t8s59AgMBAAECggEAD2CrJdPNka+k0B7/oTkHzQIUpdyvokZtCo5mTd2KxEuo\ng6W/Wy+0yBqxsmx11iewapiI1T/DuiwPdVHf/VYiTPa2lPhtfmY7HlvkMdzrOE15\n0NrRMfpHkaWVekG3jqNbM+HVxdaWY/ljmZqVLLfEZVc1I3zQDjEFp3oVRZ3haY5U\nCsmy0aNzqDXkyyIgRiEkYKiHDnPL4TO8Wreu+9xEtdGha+x8rUaBTRNfXcoK/Z/p\npUunLK+J5hu+dHATAdXzeHPwm9ZsK4w9urvYo29QUtmj3acHsHXDRf556XySSLj2\nKM1whz7m+MUbwFnOOEWMwrbIMVSLLKgiqnBLiHyzwQKBgQDiiMzS1oyxC1NZD5YE\nGcKKR4UaRfh+KwPEabc/jpg9h+/9XxkOgYXc07iIcZVcYSzMrfUe/P2sfuJmqElR\nIALAx4eqIq2ZTd2mgf5DYikvQzTowqxz4nT2TliqUiXd+K8u3Kni422688xFnevP\nskvnovTjdz9awFV9Vv1rS5D9dwKBgQDhHMcyqJkWVwVT4CpHHhOudv0/0ickXZ2V\nLpbjdBftHzyS38RIfR0/TbsdwPz3i9bCeIisTNGIfPClUcPEfKUyU0pLh9lXBrmM\nq/fMFCKo66bDAa8oznsx7jHAdFrkjif1QYuTFfdKrKgnRP6icSNjqRNbwhmimtnZ\npF4ZNRKAqwKBgA21dZ+0uCLmqo6TMOLipDE2Dsn+PgF0nO+/7gT8nh3rIgzVOnD0\nSaOJdHtdVEqY3tssE89iQ/+yVgUcXgN4ynHcIUuceaDzY1x2NWrif9eKW6NSVJlW\ntPlK2HbGLeB28jMFy4oddUCBDHWSDvksswc7h1JUnxLg3MuO/hsGIaoVAoGBAIvU\nuXOhQL6cvWV1eC2G5EjaBsOPAdtX/1u8feO5qGcVoSXGs4EnnnRFD3cS+s+14Gga\nQSNt8DXtDfpTCNzTZDYXgK3cK8ggGD/mTl1JIKJ3BrZZJHmfkOzZ/bODUzZnizCQ\nT2fFHEAZcbY66ET1LDtqueikcBIOSEYmEIFt8xlTAoGAZypKXZAb3Tixk5CXju8N\nf3T4ALWuBPjLisgCpvjkhASkyO9NIjgVbVj6yruVRyJk9f4zMSzteym1QRZL3tK4\nmb04u+EMjEqs1xAEH0KoMSSYfCL/63NaxSKfBB6x9NNC0/gvESnMfaC+X11RSQQj\n3wnSOh1WAVJkQ0DdVC+T5/Y=\n-----END PRIVATE KEY-----\n",
  }),
});

const auth = admin.auth();

async function deleteFirebaseUser() {
  const emailToDelete = 'ahmetcanuzum1453+ahmetuzum@gmail.com';
  const uidToDelete = '2TzRKkC2U2g8CleXC1nLUDHEz7b2';

  try {
    console.log(`🔍 Firebase'de kullanıcı aranıyor: ${emailToDelete}`);
    
    // UID ile direkt sil
    await auth.deleteUser(uidToDelete);
    console.log(`✅ Firebase'den silindi: UID=${uidToDelete}, email=${emailToDelete}`);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      console.log('ℹ️  Firebase\'de bu kullanıcı zaten yok veya zaten silinmiş.');
    } else {
      console.error('❌ Firebase silme hatası:', err.message);
    }
  }

  // Kontrol: Firebase kullanıcılarını listele
  console.log('\n📋 Firebase kullanıcıları (kontrol):');
  const listResult = await auth.listUsers(10);
  listResult.users.forEach(u => {
    console.log(`  - ${u.uid}: ${u.email}`);
  });
  
  console.log('\n✅ Firebase temizliği tamamlandı!');
}

deleteFirebaseUser();
