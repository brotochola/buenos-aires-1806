# par.sh puerto TT : cada vista en su propio navegador, para no quedarse sin memoria
P=$1; shift; for v in "$@"; do P=$((P+1)); TT="[$v]" timeout 260 node ve.mjs $P g16.mjs 2>&1 | grep -v "warning THREE\|visible\|gente"; done; echo FIN
