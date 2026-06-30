<?php
$userAgent = $_SERVER['HTTP_USER_AGENT'];

if (stripos($userAgent, 'Android') !== false) {
    header('Location: https://play.google.com/store/apps/details?id=com.kaltoft.plshowet&hl=da');
    exit;
}

if (stripos($userAgent, 'iPhone') !== false || stripos($userAgent, 'iPad') !== false || stripos($userAgent, 'iOS') !== false) {
    header('Location: https://apps.apple.com/dk/app/pl-showet-om-premier-league/id6746252229');
    exit;
}

header('Location: https://plshowet.dk');
exit;

?>