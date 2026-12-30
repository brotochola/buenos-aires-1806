b=https://files1.makehumancommunity.org/asset_packs
for f in shirts01/shirts01_cc0 shirts02/shirts02_ccby shirts03/shirts03_ccby skirts01/skirts01_cc0 dress02/dress02_cc-by dress03/dress03_cc-by hats03/hats03_cc-by pants01/pants01_cc0 pants02/pants02_ccby skins02/skins02_cc0 hair01/hair01_cc0 hair02/hair02_ccby shoes01/shoes01_cc0; do curl -sL -C - --retry 3 -o packs/${f#*/}.zip $b/$f.zip & done
curl -sL -C - --retry 5 -o sys.zip https://files2.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip & wait; echo LISTO
