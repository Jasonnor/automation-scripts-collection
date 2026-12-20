// ==UserScript==
// @name         Bilibili Mark Watched
// @namespace    BiliSearchViewed
// @version      2026.12.19.2
// @description  Manually mark watched videos on Bilibili so watched and unwatched ones are easy to tell apart. Covers home, video, history, watch later, user space, and search. Other pages are left alone. On a video page, the current part is marked watched after 80% of it has played. On the dynamics feed, any post scrolled past is marked read, and a button hides watched and read posts. Once the unread ones run out, a bar at the end of the list loads one older page per click. A block word list collapses feed posts whose author, title or text contains one of the words.
// @note         Forked from https://greasyfork.org/en/scripts/374894.
// @author       Jasonnor, Truazusa
// @match        https://search.bilibili.com/*
// @match        https://space.bilibili.com/*
// @match        https://t.bilibili.com/*
// @match        https://www.bilibili.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=bilibili.com
// @require      https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js
// @downloadURL  https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/bilibili-mark-watched.js
// @updateURL    https://raw.githubusercontent.com/Jasonnor/automation-scripts-collection/master/js/bilibili-mark-watched.js
// @grant        unsafeWindow
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// ==/UserScript==

// 0 is invisible and 1 is opaque.
// Unwatched button.
var opacitybtnView = 0.6;

var GM_addStyle = GM_addStyle || function(css) {
  var style = document.createElement("style");
  style.type = "text/css";
  style.appendChild(document.createTextNode(css));
  document.getElementsByTagName("head")[0].appendChild(style);
};

// Wh0, Ga10, and Ga5 follow html.bili_dark, so the same rules stay readable in both themes.
let staticStyle = `
.btnView{opacity:`+opacitybtnView+`;background:var(--Wh0,#fff);color:var(--Ga10,#18191c)!important;width:fit-content;line-height:16px;font-size:12px;text-align:center;cursor:pointer;display:inline-block;position:absolute;left:0;top:0;z-index:2;border:1px solid var(--Ga5,#9499a0);border-radius:3px;padding:3px 5px;box-shadow:0 0 0 1px rgba(0,0,0,.35);}
.btnView:hover{opacity:1;background:var(--Ga10,#18191c);color:var(--Wh0,#fff)!important;}
.btnIsView{--bili-viewed-check:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1.8 5.1 4 7.3 8.2 2.8' fill='none' stroke='%23fff' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");opacity:1!important;top:6px;left:6px;width:16px!important;height:16px!important;padding:0!important;border:none!important;border-radius:50%!important;box-shadow:none!important;font-size:0!important;line-height:0!important;color:transparent!important;background-color:rgba(0,0,0,.55)!important;background-image:var(--bili-viewed-check)!important;background-repeat:no-repeat!important;background-position:center!important;background-size:10px 10px!important;}
.btnIsView:hover{background-color:rgba(0,0,0,.8)!important;background-image:var(--bili-viewed-check)!important;color:transparent!important;}
.btnSetAllViewed,.btnRefresh,.btnUnwatchedOnly,.btnBlockWords,.btnDynLoadMore,.bili-block-panel__actions a{display:inline-block;background:var(--Wh0,#fff);font-size:14px;border:1px solid var(--Ga5,#9499a0);border-radius:5px;color:var(--Ga10,#18191c)!important;padding:3px 5px;cursor:pointer;word-break:keep-all;}
.btnSetAllViewed:hover,.btnRefresh:hover,.btnUnwatchedOnly:hover,.btnUnwatchedOnly.is-on,.btnBlockWords:hover,.btnBlockWords.is-on,.btnDynLoadMore:hover,.bili-block-panel__actions a:hover{background:var(--Ga10,#18191c);color:var(--Wh0,#fff)!important;}`;

var searchStyle = `
/*Search results*/
.btnList{display:inline-block;background:#fff;border:1px solid #999;border-radius:5px;color:#999;padding:3px 5px;cursor:pointer;}
.btnList:hover{background:#aaa;color:#fff;}
.btnListSave{display:inline-block;display:none;background:#fff;border:1px solid #999;border-radius:5px;color:#999;padding:3px 5px;cursor:pointer;}
.btnListSave:hover{background:#aaa;color:#fff;}
.viewList{width:100%;height:120px;margin:10px 0;display:none;color:#999;padding:3px 5px;}
.btnList{position:absolute;top:11px;right:0;}
.btnListSave{position:absolute;top:11px;right:83px;}
.search-input .search-input-container .search-input-wrap{margin:0 10px 0 0;}
/*Bangumi search results*/
.media-card-content-footer-btns{height:45px!important;}
.p_relativeSpan{position:relative;padding:0 0 22px;display:inline-block;}
.p_relativeSpan .btnView{left:-1px;top:unset;bottom:0;position:absolute;border:none;}
.media-footerClone{position:absolute;}
.media-footerClone a{margin-right:8px;}
.media-footerClone .media-footer-badge{top:-14px;}
.bangumi-pgc-list .media-item{overflow-y:auto;}
.media-card>.btnView{left:8px;}
.media-card-image-follow[data-v-402c7b9e]{top:22px;}
/*Variety search results*/
.selConSpan{position:relative;}
.selConSpan .btnView{top:8px;left:4px;}
.media-footer-select-content-item{padding:0 6px 0 48px!important;}
`;

const spaceStyle = `
/*User space*/
.btnRefresh{margin:0 0 0 16px;line-height:20px;}
.n-inner .btnRefresh{top:5px;position:relative;}
/*Space home: their videos and collections*/
.small-item .cover{background:none!important;}
.small-item .btnView{top:10px;left:10px;}
/*Space home: their videos*/
#page-index .video .small-item:nth-child(4n+1) .btnView{left:0;}
/*Space home: a collection*/
.channel-video .small-item:nth-child(4n+1) .btnView{left:0;}
/*Dynamics*/
.bili-dyn-content__orig__major{position:relative;}
.bili-dyn-list-tabs{position:relative;}
.bili-dyn-list-tabs .bili-dyn-tools{position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:2;display:flex;gap:6px;}
.bili-dyn-tools a{line-height:22px;}
.bili-dyn-sidebar__btn.is-on{background:var(--brand_blue,#00aeec)!important;color:#fff!important;}
.bili-dyn-blocked{cursor:pointer;padding:8px 16px;border-radius:6px;background:var(--Wh0,#fff);color:var(--Ga5,#9499a0);font-size:13px;}
.bili-dyn-blocked>*{display:none!important;}
.bili-dyn-blocked::before{content:"已屏蔽：" attr(data-bili-blocked) " · 点击展开";}
.bili-block-panel{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:10000;width:320px;padding:16px;border:1px solid var(--Ga5,#9499a0);border-radius:8px;background:var(--Wh0,#fff);color:var(--Ga10,#18191c);font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.3);}
.bili-block-panel p{margin:6px 0;color:var(--Ga5,#9499a0);font-size:12px;}
.bili-block-panel textarea{box-sizing:border-box;width:100%;height:200px;padding:6px;border:1px solid var(--Ga5,#9499a0);border-radius:4px;background:transparent;color:inherit;font-size:14px;resize:vertical;}
.bili-block-panel__actions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;}
.bili-unwatched-only .bili-dyn-list__item:has(.btnIsView),.bili-unwatched-only .bili-dyn-read:not(.bili-dyn-read-new){display:none!important;}
.bili-dyn-read .bili-dyn-time::after{content:" · 已读";}
.bili-dyn-caught-up{display:flex;align-items:center;justify-content:center;gap:12px;margin:12px 0;padding:16px;border:1px dashed var(--Ga5,#9499a0);border-radius:6px;background:var(--Wh0,#fff);color:var(--Ga10,#18191c);font-size:14px;}
.btnDynLoadMore.is-busy{opacity:.5;cursor:default;pointer-events:none;}
/*Uploads, list layout*/
#submit-video-list .list-list .btnView{top:20px;left:0;}
/*Collections, list layout*/
.series-item .btnView{top:10px;left:10px;}
/*Collection detail after More*/
.channel-detail .btnView{top:20px;}
/*Favorites*/
.fav-video-list .btnView{top:0;left:0;z-index:9;}
/*Keep the button above the cover preview that plays on hover.*/
.bili-video-card .btnView{z-index:101;}
`;

const historyStyle = `
/*History*/
.btnView{left:unset;right:0;}
.btnSetAllViewed,.btnRefresh{line-height:22px;margin-right:16px;}
`;

var videoStyle = `
/*Video page*/
/*Main video info bar*/
.video-info-detail-list .pubdate-ip .btnView{position:unset;margin:0 0 0 10px;border:none;width:35px;}
/*Recommendations shown after playback ends*/
.bpx-player-ending-related-itemDiv{position:relative;float:left}
.bpx-player-ending-related-itemDiv .btnView{opacity:0.9;}
.bpx-player-ending-related-itemDiv .btnIsView{opacity:0.7;}
/*Toolbar under the main video*/
.video-toolbar-right .btnRefresh{line-height:22px;}
/*Subscribed collection or part list, with a cover or a title only*/
.normal-base-item .cover,.simple-base-item{position:relative;}
.simple-base-item .btnView{top:4px;left:4px;}
.simple-base-item.normal,.simple-base-item.head{padding:0 10px 0 48px;}
.page-list .page-item{padding:0 10px 0 65px;}
.page-list .page-item .btnView{left:20px;}
/*Part list, grid of numbered titles*/
.rcmd-tab .video-pod .video-pod__body .video-pod__list.multip.grid>.page{padding-bottom:25px;height:50px;}
.page{position:relative;}
.page .btnView{position:absolute;bottom:0;top:unset;left:6px;width:32px;}
`;

var festivalVideoStyle = `
/*Festival video page*/
.video-section-title{z-index:3!important;}
.video-episode-card__cover .btnView{line-height:12px;width:25px;}
.recommend-video-card{position:relative;}
.recommend-video-card .btnView{right:unset;top:6px;line-height:12px;width:25px;}
.video-toolbar-content_right .btnRefresh{position:relative;top:0;right:15px;line-height:21px;border-radius:2px;}
.video-toolbar-content_left .btnView{position:relative;line-height:16px;height:16px;top:9px;}`;

var watchlaterStyle = `
/*Watch later list*/
.btnView{left:unset;right:0;z-index:201;}
.btnSetAllViewed,.btnRefresh{font-size:14px;line-height:22px;}
`;

var listPlayStyle = `
/*Watch later player*/
.tip-info .btnRefresh{font-size:12px;position:absolute;right:0;}
.player-auxiliary-playlist-item{position:relative;}
.player-auxiliary-playlist-item .btnView{position:absolute;top:6px;left:65px;}
.player-auxiliary-playlist-item:first-child .btnView{top:0;}
/*Watch later player, older layout*/
.main .btnView{left:0;width:25px;line-height:12px;}
.multip-list-item .left-part{position:relative;padding:0 0 0 40px;}
.multip-list .multip-list-item-active[data-v-079b367a]{padding:0 10px;}
.multip-list-item .btnView{left:0;width:25px;line-height:12px;}
.video-info-detail-list .btnView{position:unset;margin:0;border:none;width:35px;}
.video-toolbar-right .btnRefresh{right:0;top:0;position:relative;}
.video-info-detail-list .pubdate-ip .btnView{position:unset;margin:0 0 0 10px;border:none;width:35px;}
`;

var popularStyle = `
/*Popular, weekly picks, and must-watch*/
.popular-video-container .btnView{width:40px}
.weekly-list .weekly-header .panel{z-index:2;}
/*Ranking*/
.popular-container .rank-container .rank-list .rank-item .btnView{font-size:14px;width:45px;height:24px;}
/*Sitewide music chart*/
._card_1kuml_6 .btnView{top:unset;left:12px;bottom:72px;border:1px solid #999;font-size:12px;}
/*Short-drama chart*/
.drama-board-listClone{justify-content:space-between;flex-wrap:wrap;display:flex;height:0;}
.board-item-wrapDiv{margin-bottom:30px;position:relative;float:left;}
.board-item-wrapDiv .btnView{right:unset;top:16px;left:182px;}`;

var indexStyle = `
/*Home*/
`;

var channelStyle = `
/*Channel*/
.card-list .btnView{left:unset;top:0;right:0;width:40px;}`;

var bangumiStyle = `
/*Bangumi player*/
.toolbar_toolbar__NJCNy .btnRefresh{right:0;cursor:pointer;}
.toolbar .btnRefresh{right:0;top:14px;cursor:pointer;}

.toolbar_toolbar__NJCNy .btnView{right:unset;width:36px;top:20px;border:none;}
.toolbar .btnView{right:60px;width:36px;top:19px;border:none;}

/*Episode list, list layout*/
.longListItem_wrap__9OsZi .btnView{right:unset;position:relative;width:36px;margin:0 7px 0 0;}
/*Episode list, grid layout*/
.numberListItem_number_list_item__wszA4 a{height:18px;}
.numberListItem_number_list_item__wszA4 .btnView{width:32px;padding:0;border-radius:1px;right:unset;left:0;border:none;}
/*PVs and extras*/
.epitem_ep_item__CPdZy .btnView{width:36px;height:24px;position:relative;float:left;margin:3px 5px 0 0;text-align:center;color:#aaa;}
.epitem_ep_item__CPdZy .btnView:hover{color:#fff;background:#aaa;}
/*Series*/
.seasonlist_ss_info__Yc7YV{width:130px;}
.seasonlist_ss_item__czhHy .btnView{height:24px;width:40px;position:relative;right:280px;}
/*Related videos*/
.RecommendItem_wrap__pJmXL{position:relative;}
.RecommendItem_wrap__pJmXL .btnView{height:22px;width:40px;position:absolute;right:unset;}
.RecommendItem_wrap__pJmXL .RecommendItem_cover__Rc3y2{background:none;}`;

var cheeseStyle = `
/*Course home*/
.block-list-item{position:relative;}
.rank dd{position:relative;}
.rank dd .btnView{right:unset;left:28px;line-height:12px;width:25px;}
.common-lazy-img{background:none;}
/*Course category search*/
.big-card .btnView{right:unset;left:0;}`;

var cheesePlayStyle =`
/*Course player*/
.section-item .btnView{line-height:12px;width:25px;left:2px;bottom:7px;top:unset;border:none;}
.layout-r .btnRefresh{position:relative;top:0;right:0;cursor:pointer;line-height:24px;margin:0 0 0 10px;}
.layout-l .btnView{position:relative;border:none;}
/*Related videos*/
.season-recommend-card{position:relative;}
.season-recommend-card .btnView{right:unset;line-height:12px;width:25px;}`

var areaStyle = `
/*Section home, or the ranking on the right of home*/
.bili-rank-list-video__item--wrap{position:relative;}
.bili-rank-list-video__item--wrap .btnView{right:-8px;color:#aaa;border:1px solid #aaa;}
.bili-rank-list-cheese__item--wrap .btnView{color:#aaa;border:1px solid #aaa;}
.bili-rank-list-ogv__item--wrap .btnView{color:#aaa;border:1px solid #aaa;}`;

var varietyStyle = `
/*Variety home*/
.side-item{position:relative;}
.side-item .btnView{width:25px;line-height:12px;}
.hot-item{position:relative;}
.column-itemDiv{-webkit-box-flex:1;flex:1;margin:0 16px 0 0;border-radius:8px;overflow:hidden;position:relative;}
.column-itemDiv .btnView{right:unset;left:0;}
.hover-item .btnView{right:unset;z-index:3;}
.web_rank_v2 .hover-item .btnView{right:0;}
/*Variety index*/
.bangumi-item{position:relative;}
.bangumi-item .btnView{right:unset;left:0;}`;

var guochangStyle = `
/*Chinese animation*/
.progress-bar-content .btnView{top:4px;right:4px;border-radius:7px;}
.timeline-weekday-hover-item .btnView{z-index:10;right:unset;}
.ranking-ratio-item-container .btnView{z-index:10;right:unset;}
/*Chinese animation subsection*/
.spread-module .lazy-img{background:none;}
.spread-module .btnView{width:25px;line-height:12px;}
.sec-rank .rank-item .btnView{width:25px;line-height:12px;right:unset;}
.rank-list .rank-item.show-detail .ri-detail{padding:0 0 0 40px;}
.rank-list .rank-item.show-detail.highlight .ri-detail{padding:0;}
.rank-list .rank-item.show-detail a:hover .ri-detail{padding:0;}
/*Chinese animation index*/
.bangumi-item{position:relative;}
.bangumi-item .btnView{right:unset;}
.bangumi-item .common-lazy-img{background:none;}
.rank-item .lazy-img{background:none;}`;

let setMethod = null;
let timer = null;
let viewVideoList = null;
const btnRefresh = $("<a class='btnRefresh' title='如果列表没出现已看/未看标识，请手动点击这个按钮进行刷新'>刷新</a>");
let btnSetAllViewed = null;
GM_addStyle(staticStyle);
$(document).ready(function(){
  pageHeight = $(window).height() * 0.66;
  var domain = location.href;
  var askIndex = domain.indexOf("?");
  if(askIndex > -1){
    domain = domain.substring(0,askIndex);
  }
  domain = domain.toLowerCase();
  if(domain.indexOf("search.") > -1){
    // Search
    GM_addStyle(searchStyle);
    setMethod = setSearchPage;
    setPageScrollMethod();
  }else if(domain.indexOf("space.") > -1){
    // User space
    GM_addStyle(spaceStyle);
    setMethod = setSpacePage;
  }else if(domain.indexOf("t.") > -1){
    // Dynamics feed
    GM_addStyle(spaceStyle);
    setMethod = setSpacePage;
    setPageScrollMethod();
    if(isDynFeed()){
      $(window).scroll(scheduleDynReadMark);
      GM_registerMenuCommand("清除动态已读记录", clearDynRead);
      GM_registerMenuCommand("编辑屏蔽词", openBlockPanel);
      $(document).on("click", ".bili-dyn-blocked", function(){
        this.classList.remove("bili-dyn-blocked");
        this.classList.add("bili-dyn-unblocked");
      });
    }
    if($(".bili-dyn-up-list__item").length == 0){
      // Avatars are not in the DOM yet. Bind again after 2 seconds.
      setTimeout(function(){
        $(".bili-dyn-up-list__item").unbind("click").click(function(){
          dynReadThisPage.clear();
          prePageScrollTop = 0;
          setTimeout(setPageRefreshMethod,2000);
        })
      },2000);
    }
  }else if(domain.indexOf("www.") > -1){
    // Main site
    var href = location.href;
    href = href.toLowerCase();
    if(href.indexOf("/bangumi/play/") > -1){
      // Bangumi player
      GM_addStyle(bangumiStyle);
      setMethod = setBangumiPage;
    }else if(href.indexOf("/cheese/play/") > -1){
      // Course player
      GM_addStyle(cheesePlayStyle);
      setMethod = setCheesePlayPage;
    }else if(href.indexOf("/cheese/") > -1){
      // Course home
      GM_addStyle(cheeseStyle);
      setMethod = setCheesePage;
    }else if(href.indexOf("/guochuang") > -1 || href.indexOf("/anime") > -1){
      // Bangumi and Chinese animation sections
      GM_addStyle(guochangStyle);
      setMethod = setGuochuangPage;
      setPageScrollMethod();
    }else if(href.indexOf("/v/musicplus") > -1){
      // New-song chart
      GM_addStyle(indexStyle);
      setMethod = setMusicplusPage;
    }else if(href.indexOf("/play/watchlater") > -1){
      // /play/watchlater redirects to /list/watchlater.
      return;
    }else if(href.indexOf("/list/") > -1){
      // List player
      // Watch later Play All opens /list/watchlater.
      // A favorite Play All opens /list/mlxxxxx.
      GM_addStyle(listPlayStyle);
      setMethod = setListPlayPage;
      // Watch later list has its own scroller.
      $("#playlist-video-action-list").scroll(function(){
        var curScrollTop = $("#playlist-video-action-list").scrollTop();
        if(Math.abs(curScrollTop - preScrollTop) > 300){
          preScrollTop = curScrollTop;
          setTimeout(function(){setMethod();},1000)
        }
      })
      setPageScrollMethod();
      // Expanding related videos loads more cards.
      $(".rec-footer").click(function(){
        setTimeout(function(){setMethod();},1000)
      });
    }else if(href.indexOf("/watchlater") > -1){
      // Watch later list, opened from Favorites.
      GM_addStyle(watchlaterStyle);
      setAllViewedMethod();
      setMethod = setWatchlaterPage;
      setPageScrollMethod();
    }else if(href.indexOf("/video/") > -1){
      // Video page
      GM_addStyle(videoStyle);
      setMethod = setVideoPage;
      setPageScrollMethod();
    }else if(href.indexOf("/festival/") > -1){
      // Festival player
      GM_addStyle(festivalVideoStyle);
      setMethod = setFestivalVideoPage;
      setPageScrollMethod();
    }else if(href.indexOf("/popular/") > -1){
      // Popular, weekly picks, must-watch, ranking, and the music chart
      GM_addStyle(popularStyle);
      setMethod = setPopularPage;
      $(".nav-tabs__item").click(function(e){
        setTimeout(function(){setMethod();},3000)
      })
      // Popular loads more as the page scrolls.
      setPageScrollMethod();
    }else if(href.indexOf("/history") > -1 ){
      // History
      GM_addStyle(historyStyle);
      setAllViewedMethod();
      setMethod = setHistoryPage;
      setPageScrollMethod();
    }else if(href.indexOf("/v/channel/") > -1 ){
      // Channel
      GM_addStyle(channelStyle);
      setMethod = setChannelPage;
      setTimeout(function(e){
        $(".discovery-panel__title").click(function(e){
          setTimeout(setMethod,2000);
        })
        $(".content-item").click(function(e){
          setTimeout(setMethod,4000);
        })
        $(".subscribe-item").click(function(e){
          setTimeout(setMethod,4000);
        })
      },2000);
    }else if(href.indexOf("/variety/") > -1 || href.indexOf("/movie/") > -1 || href.indexOf("/tv/") > -1 || href.indexOf("/documentary/") > -1){
      // Variety, movie, TV, and documentary sections
      GM_addStyle(varietyStyle);
      setMethod = setVarietyPage;
      setPageScrollMethod();
    }else if(href.endsWith(".com/") || href.indexOf(".com/?") > -1 || href.indexOf(".com/index.html") > -1){
      // Home
      GM_addStyle(indexStyle);
      setMethod = setIndexPage;
      setPageScrollMethod();
      setTimeout(function(){
        $(".feed-roll-btn").click(function(e){
          setTimeout(setMethod,2000);
        })
        $(".flexible-roll-btn").unbind("click").click(function(){
          setTimeout(setMethod,2000);
        })
      },2000);
    }else{
      // Other section homes: kichiku, dance, entertainment, tech, food, games, music, film, knowledge, news, and more.
      GM_addStyle(areaStyle);
      setMethod = setAreaPage;
      setPageScrollMethod();
      $(".channel-nav-sub-item").click(function(e){
        setTimeout(function(){setMethod();},1000)
      })
    }
  }
  btnRefresh.click(function(){
    setPageRefreshMethod();
  })
  // Check every 3 seconds, up to 5 times.
  if(setMethod != null){
    timer = setInterval(checkBtnViewLoad,3000);
  }
});

var preScrollTop = 0;// Previous offset of a nested scroller.
var pageHeight = 600; // Refresh after the page moves by two-thirds of the viewport.
var curPageScrollTop = 0; // Current page scroll offset.
var prePageScrollTop = 0; // Previous page scroll offset.
var setPageScrollMethod = function(){
  $(window).scroll(function(){
    if(dynLoadKicking){
      return;
    }
    var curPageScrollTop = $(document).scrollTop();
    if(Math.abs(curPageScrollTop - prePageScrollTop) > pageHeight){
      prePageScrollTop = curPageScrollTop;
      setTimeout(setMethod,1000);
    }
  })
}

var setPageRefreshMethod = function(){
  $(".btnView").remove();
  viewVideoMap = {};
  setMethod();
  setTimeout(function(e){
    setMethod();
  },3000);
}

const setAllViewedMethod = function(){
  btnSetAllViewed = $("<a class='btnSetAllViewed' title='一键设置未看视频为已看。只针对当前页面已加载出来的视频（带未看按钮的）。可以拉到页面底部加载出更多的视频再点这个。执行该操作后不可进行撤销，可根据个人情况进行使用。'>一键已看</a>")
  btnSetAllViewed.click(function(){
    if(!confirm($(this).attr("title"))){
        return;
    }
    $(".btnNotView").each(function(idx){
        saveGMVideoList($(this).data("av"),true);
    });
    setPageRefreshMethod();
  })
}

// Course player
var setCheesePlayPage = function(){
  var refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    $(".layout-r").append("<a class='btnRefresh' title='如果列表没出现已看/未看标识，请手动点击这个按钮进行刷新'>刷新↗</a>");
    $(".btnRefresh").click(function(){
      setPageRefreshMethod();
    })
  }
  var indexJson = document.getElementById("app")._vnode.appContext.config.globalProperties.$pinia.state._rawValue.index;
  if(indexJson == null){
    return;
  }
  setVideoIsViewed($(".archive-tool-box"),".layout-l",0,"ep"+indexJson.currentEp.id,true);
  // Course outline
  var epoArr = indexJson.epList;
  $(".section-item").each(function(idx){
    setVideoIsViewed($(this),".season-info",0,"ep"+epoArr[idx].id,true,true);
  })
  // Related videos
  var rEpoArr = indexJson.viewInfo.recommend_seasons;
  $(".season-recommend-card").each(function(idx){
    setVideoIsViewed($(this),coverItemClass,0,"ss"+rEpoArr[idx].id);
  })
  $(".section-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,5000);
  })
  setBtnView();
}

// Course home
var setCheesePage = function(){
  // Cards
  $(".block-list-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Ranking cards
  $(".rank dd").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Category search, large cards
  $(".big-card").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Category search, small cards
  $(".small-card").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  $(".radio-button-box .item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".mode-trigger span").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".page-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(document).unbind('keyup').keyup(function(event){
    if(event.keyCode ==13){
      setTimeout(setPageRefreshMethod,2000);
    }
  });
  setBtnView();
}

// Chinese animation section
var setGuochuangPage = function(){
  // Scrolling recommendations
  $(".progress-bar-content").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Landscape covers
  $(".horizontal-ratio-item-inner").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Season calendar
  $(".timeline-weekday-hover-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Trending Chinese animation
  $(".ranking-ratio-item-container").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // New and hot
  $(".item-wrap").each(function(idx){
    var epid = $(this).children("a")[0].__vue__.$parent.item.episode_id;
    setVideoIsViewed($(this),coverItemClass,0,"ep"+epid,false,false);
  });
  // Subsection: latest and ordinary cards
  $(".spread-module").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Subsection: popular cards
  $(".rank-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  $(".tabs-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,3000);
  })
  $(".week-day-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  $(".next-page").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  $(".prev-page").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  // Index results
  $(".bangumi-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  $(".sort-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".filter-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".tag-item").unbind("click").click(function(e){
    setTimeout(setMethod,1000);
  })
  $(".read-push").unbind("click").click(function(e){
    setTimeout(setMethod,1000);
  })
  $(".tab-list li").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".dropdown-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".page-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(document).unbind('keyup').keyup(function(event){
    if(event.keyCode ==13){
      setTimeout(setPageRefreshMethod,1000);
    }
  });
  setBtnView();
}

// New-song chart
var setMusicplusPage = function(){
  // The lead card and the six beside it
  $(".video-card-reco").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Popular recommendations
  $(".card-pic").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  $(".tabs a").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  $(".more").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  $(".type-group li").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  $(".main-menu a").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  $(".pager a").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,1000);
  })
  $(document).unbind('keyup').keyup(function(event){
    if(event.keyCode ==13){
      setTimeout(setPageRefreshMethod,1000);
    }
  });
  setBtnView();
}

// Bangumi player
var setBangumiPage = function(){
  var linkArr = $("link");
  var linkRel = "";
  var linkHref = "";
  for(var i = 0 ; i < linkArr.length ;i++){
    linkRel = $(linkArr[i]).attr("rel");
    if(linkRel != "canonical"){
      continue;
    }
    linkHref = $(linkArr[i]).attr("href");
    if($(".toolbar").length > 0){
      setVideoIsViewed($(".player-left-components"),".toolbar",2,linkHref,true);
    }else{
      setVideoIsViewed($(".player-left-components"),".toolbar_toolbar__NJCNy",2,linkHref,true);
    }
    break;
  }
  var refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    if($(".toolbar").length > 0){
      $(".toolbar").append("<a class='btnRefresh' title='如果列表没出现已看/未看标识，请手动点击这个按钮进行刷新'>刷新→</a>");
    }else{
      $(".toolbar_toolbar__NJCNy").append("<a class='btnRefresh' title='如果列表没出现已看/未看标识，请手动点击这个按钮进行刷新'>刷新→</a>");
    }

    $(".btnRefresh").click(function(){
      setPageRefreshMethod();
    })
  }
  if($(".toolbar").length > 0){
  }else{
    // Episodes, list layout
    $(".longListItem_wrap__9OsZi").each(function(){
      var pArr = Object.getOwnPropertyNames(this);
      if(pArr.length == 0){
        return;
      }
      var epId = eval("this."+pArr[0]+".return.key");
      setVideoIsViewed($(this),".longListItem_title__Xziqq",0,"ep"+epId,true,true);
      $(this).children("a:eq(1)").unbind("click").click(function(e){
        setTimeout(setPageRefreshMethod,2000);
      })
    })
    // Episodes, grid layout
    $(".numberListItem_number_list_item__wszA4").each(function(){
      setVideoIsViewed($(this),"a",0,null,true,true);
      $(this).children("a:eq(1)").unbind("click").click(function(e){
        setTimeout(setPageRefreshMethod,2000);
      })
    })
    $(".modeChangeBtn_wrap__NOGS3").unbind("click").click(function(e){
      setTimeout(setPageRefreshMethod,1000);
    })
    // Series
    $(".seasonlist_ss_item__czhHy").each(function(){
      setVideoIsViewed($(this),coverItemClass);
    })
    $(".seasonlist_expand_more__VcTha").unbind("click").click(function(e){
      setTimeout(setPageRefreshMethod,2000);
    })
    // PVs and extras
    $(".epitem_ep_item__CPdZy").each(function(){
      setVideoIsViewed($(this),"a",0,null,true,true);
      $(this).children("a:eq(1)").unbind("click").click(function(e){
        setTimeout(setPageRefreshMethod,2000);
      })
    })
    // Related videos
    $(".RecommendItem_wrap__pJmXL").each(function(){
      setVideoIsViewed($(this),coverItemClass);
      $(this).children("a:first").unbind("click").click(function(e){
        setTimeout(setPageRefreshMethod,3000);
      })
      // Playback can end without a recommendation list.
    })
  }
  setBtnView();
}

// Channel
var setChannelPage = function(){
  // Cards
  $(".video-card__content").each(function(){
    setVideoIsViewed($(this),coverItemClass,0,null,false,false,false,true); // Skip the rank 1/2/3 badge image.
  });
  $(".go-channel-btn").unbind("click").click(function(e){
    setTimeout(setMethod,2000);
  })
  // The right-hand list has its own scroller.
  $("#container").unbind("scroll").scroll(function(){
    var curScrollTop = $("#container").scrollTop();
    if(Math.abs(curScrollTop - preScrollTop) > pageHeight){
      preScrollTop = curScrollTop;
      setTimeout(setMethod,2000);
    }
  })
  $(".van-tabs-tab").unbind("click").click(function(e){
    setTimeout(setMethod,2000);
  })
  $(".year-selector__item").unbind("click").click(function(e){
    setTimeout(setMethod,2000);
  })
  $(".play-selector__item").unbind("click").click(function(e){
    setTimeout(setMethod,2000);
  })
  $(".relative-tags div a").unbind("click").click(function(e){
    setTimeout(setMethod,2000);
  })
  setBtnView();
}

// Variety, movie, TV, and documentary sections
var setVarietyPage = function(){
  // Top carousel
  $(".side-item").each(function(){
    setVideoIsViewed($(this),".title",0,null,false,false);
  });
  // Variety card, landscape cover
  $(".hot-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Variety card, portrait cover
  $(".hover-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Variety card, square cover. Wrap it so the button can be positioned.
  var itemDivArr = $(".column-itemDiv");
  if(itemDivArr.length == 0){
    var itemArr = $(".column-item");
    for(var i = 0 ; i < itemArr.length ;i++){
      var divObj = $("<div class='column-itemDiv'></div>");
      divObj.append(itemArr[i]);
      $(".module-column").append(divObj);
    }
  }
  // Square cover: .column-item is wrapped as .column-itemDiv.
  $(".column-itemDiv").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Index results
  $(".bangumi-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  $(".sort-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".filter-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,2000);
  })
  setBtnView();
}

// Other sections
var setAreaPage = function(){
  // Cards
  $(".bili-video-card__wrap").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Popular cards
  $(".bili-rank-list-video__item--wrap").each(function(){
    setVideoIsViewed($(this),".rank-video-card");
  });
  $(".roll-btn").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,3000);
  })
  // More, next to Refresh
  $(".tags-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,3000);
  })
  $(".channel-select-content-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,3000);
  })
  setBtnView();
}

var setPopularPage = function(){
  // Popular cards
  $(".video-card__content").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Ranking cards
  $(".img").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Music-chart cards
  $("._card_1kuml_6").each(function(){
    setVideoIsViewed($(this),coverItemClass,0,null,false,false,true,true);
  });
  // Short-drama cards. Wrap them so the button can be positioned.
  var itemListArr = $(".drama-board-listClone");
  if(itemListArr.length == 0){
    $(".drama-board-list").each(function(idx){
      var objOffset = $(this).offset();
      var cloneObj = $(this).clone();
      $(cloneObj).addClass("drama-board-listClone");
      $(cloneObj).addClass("drama-board-listClone_"+idx);
      $(cloneObj).removeClass("drama-board-list");
      $(this).parent().append(cloneObj);
      // Wrap each cloned card so the button can be positioned.
      var itemArr = $(".drama-board-listClone_"+idx+" .board-item-wrap");
      for(var i = 0; i < itemArr.length;i++){
        var divObj = $("<div class='board-item-wrapDiv'></div>");
        divObj.append(itemArr[i]);
        $(".drama-board-listClone_"+idx).append(divObj);
      }
      // Line the clone up with the original.
      $(cloneObj).offset(objOffset);
      $(this).attr("style","opacity:0;");
    })
  }
  $(".board-item-wrapDiv").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  })
  // Changing the weekly issue reloads the list.
  $(".panel .select-item").click(function(e){
    setTimeout(setPageRefreshMethod,5000);
  })
  $(".rank-tab li").click(function(e){
    $(".btnView").remove();
    setTimeout(setMethod,3000);
  })
  $(".periodShow").unbind("click").click(function(e){
    setTimeout(function(){
      $(".periodList .periodItem").unbind("click").click(function(e){
        $(".btnView").remove();
        setTimeout(setMethod,3000);

      })
    },500)
  })
  // Changing the short-drama issue removes the clone overlay.
  $(".dropdown-item").unbind("click").click(function(e){
    $(".drama-board-listClone").remove();
    $(".drama-board-list").removeAttr("style");
    setTimeout(setMethod,2000);
  })
  // Switching the short-drama tab removes the clone overlay.
  $(".switch-tabs .tab").unbind("click").click(function(e){
    var tabIndex = $(this).index();
    var objOffset = $(".drama-board-list:eq("+tabIndex+")").offset();
    $(".drama-board-listClone_"+tabIndex).offset(objOffset);
  })
  setBtnView();
}

var setIndexPage = function(){
  // Recommended cards
  $(".bili-video-card").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  setBtnView();
}

// 80% of media time in video.played marks the part. Seeks are not in those ranges.
// A replaced element starts with empty ranges, so the previous total is kept.
// ended counts only within a second of the end, including after a seek there.
var playbackWatchedRatio = 0.8;
var playbackEndSlack = 1;
var playbackWatchId = null;
var playbackElement = null;
var playbackWatched = 0;
var playbackLastPlayed = 0;
var playbackDuration = 0;
var autoMarkSuppressedId = null;
var playbackWatchTimer = null;

var pageVideoId = function(initState){
  var id = initState.bvid;
  if(initState.videoData.videos > 1){
    id = id + "-" + initState.p;
  }
  return id;
};

var storageVideoId = function(id){
  if(!id){
    return null;
  }
  if(id.startsWith("BV") || id.startsWith("bv")){
    return id.substr(2);
  }
  return id;
};

var playedSeconds = function(video){
  var ranges = video.played;
  if(!ranges){
    return 0;
  }
  var total = 0;
  for(var i = 0; i < ranges.length; i++){
    var span = ranges.end(i) - ranges.start(i);
    if(span > 0){
      total += span;
    }
  }
  return total;
};

var applyPlayedSample = function(watched, lastPlayed, playedNow, isNewElement){
  if(isNewElement){
    return {watched: watched + playedNow, lastPlayed: playedNow, reset: false};
  }
  var delta = playedNow - lastPlayed;
  if(delta < 0){
    return {watched: watched + playedNow, lastPlayed: playedNow, reset: true};
  }
  if(delta > 0){
    return {watched: watched + delta, lastPlayed: playedNow, reset: false};
  }
  return {watched: watched, lastPlayed: lastPlayed, reset: false};
};

var playbackShouldMark = function(watched, duration){
  return Number.isFinite(duration) && duration > 0 && watched / duration >= playbackWatchedRatio;
};

var playbackReachedEnd = function(current, duration){
  return Number.isFinite(duration) && duration > 0 && Number.isFinite(current) && duration - current <= playbackEndSlack;
};

var markPlaybackWatched = function(id){
  if(!id || autoMarkSuppressedId === String(id) || getBvIsViewed(id)){
    return;
  }
  if(!saveGMVideoList(id, true)){
    return;
  }
  $(".btnView").each(function(){
    var btn = $(this);
    if(String(btn.data("av")) !== String(id) || btn.data("view") == 1){
      return;
    }
    btn.text("已看");
    btn.attr("title","已看");
    btn.data("view", 1);
    btn.removeClass("btnNotView");
    btn.addClass("btnIsView");
  });
};

var tryMarkPlayback = function(id){
  if(playbackShouldMark(playbackWatched, playbackDuration)){
    markPlaybackWatched(id);
  }
};

var onPlaybackTime = function(e){
  if(playbackElement && e.target !== playbackElement){
    return;
  }
  watchPlayback();
};

var onPlaybackEnded = function(e){
  var video = e.target;
  if(!playbackReachedEnd(video.currentTime, video.duration)){
    return;
  }
  markPlaybackWatched(video.__biliMarkPlayedId);
};

var bindPlaybackEvents = function(video){
  if(video.__biliMarkPlayed){
    return;
  }
  video.__biliMarkPlayed = true;
  video.__biliMarkPlayedId = playbackWatchId;
  video.addEventListener("timeupdate", onPlaybackTime);
  video.addEventListener("ended", onPlaybackEnded);
};

var ensurePlaybackTimer = function(){
  if(playbackWatchTimer != null){
    return;
  }
  playbackWatchTimer = setInterval(watchPlayback, 1000);
};

var rememberDuration = function(video){
  if(video && Number.isFinite(video.duration) && video.duration > 0){
    playbackDuration = video.duration;
  }
};

var watchPlayback = function(){
  var initState = unsafeWindow.__INITIAL_STATE__;
  if(!initState || !initState.bvid || !initState.videoData){
    return;
  }
  var id = storageVideoId(pageVideoId(initState));
  if(!id){
    return;
  }
  var video = document.querySelector(".bpx-player-video-wrap video");
  if(id !== playbackWatchId){
    if(playbackWatchId){
      if(playbackElement){
        var leaving = applyPlayedSample(playbackWatched, playbackLastPlayed, playedSeconds(playbackElement), false);
        if(!leaving.reset){
          playbackWatched = leaving.watched;
          playbackLastPlayed = leaving.lastPlayed;
        }
      }
      tryMarkPlayback(playbackWatchId);
      autoMarkSuppressedId = null;
    }
    var switched = playbackWatchId != null;
    var leavingElement = playbackElement;
    playbackWatchId = id;
    playbackWatched = 0;
    playbackDuration = 0;
    if(switched && video && leavingElement === video){
      // Ranges already counted belong to the previous part until this element reloads.
      playbackLastPlayed = playedSeconds(video);
      rememberDuration(video);
      ensurePlaybackTimer();
      return;
    }
    if(switched){
      playbackElement = null;
      playbackLastPlayed = 0;
    }
  }
  if(!video){
    ensurePlaybackTimer();
    return;
  }
  if(playbackElement && playbackElement !== video){
    var frozen = applyPlayedSample(playbackWatched, playbackLastPlayed, playedSeconds(playbackElement), false);
    playbackWatched = frozen.watched;
    playbackLastPlayed = frozen.lastPlayed;
  }
  var playedNow = playedSeconds(video);
  var isNewElement = playbackElement !== video;
  var sample = applyPlayedSample(playbackWatched, playbackLastPlayed, playedNow, isNewElement);
  playbackWatched = sample.watched;
  playbackLastPlayed = sample.lastPlayed;
  if(sample.reset){
    video.__biliMarkPlayedId = playbackWatchId;
  }
  if(isNewElement){
    bindPlaybackEvents(video);
    playbackElement = video;
  }
  rememberDuration(video);
  tryMarkPlayback(id);
  ensurePlaybackTimer();
};

var setVideoPage = function(){
  var refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    // Place Refresh to the right of the note button's more menu.
    $(".video-toolbar-right").append(btnRefresh);
    btnRefresh.text("刷新↗");
  }
  var initState = unsafeWindow.__INITIAL_STATE__;
  if(!initState){
    return;
  }
  // A multi-part video is stored as bvid-part.
  var bvid = pageVideoId(initState);
  watchPlayback();
  if($(".video-info-meta").length > 0){
    setVideoIsViewed($(".video-info-meta"),".pubdate-ip",0,bvid,true);
    // Overflow popup, when the info bar has one.
    setVideoIsViewed($(".overflow-panel"),".pubdate-ip",0,bvid,true);
  }else{
    // Detail-list layout.
    setVideoIsViewed($(".video-info-detail-list"),".pubdate-ip",0,bvid,true);
    // Overflow popup, when the info bar has one.
    setVideoIsViewed($(".overflow-panel"),".pubdate-ip",0,bvid,true);
  }

  // Subscribed collection
  $(".pod-item").each(function(){
      var targetObj = $(this).find(".cover:first");
      var bvNum = $(this).data("key");
      if(targetObj.length > 0){
        // With a cover.
        setVideoIsViewed(targetObj,coverItemClass,0,bvNum);
      }else{
        // Title only.
        setVideoIsViewed($(this),".title",0,bvNum,true,true);
      }
      // This item has a part list.
      var multiPObj = $(this).children(".multi-p");
      if(multiPObj.length > 0){
        multiPObj.children(".page-list").children(".page-item").each(function(idx){
          setVideoIsViewed($(this),".title",0,bvNum+"-"+(idx+1),true,true);
        });
      }
  })
  // Part list
  $(".multip .video-pod__item").each(function(idx){
      // Title only.
      setVideoIsViewed($(this),".title",0,initState.bvid+"-"+(idx+1),true,true);
  })
  // Part list, grid layout
  $(".multip.grid .page").each(function(idx){
      // Title only.
      if($(this).children("span").length == 0){
        $(this).append("<span></span>");
      }
      setVideoIsViewed($(this),"span",0,initState.bvid+"-"+(idx+1),true,true);
  })
  // Related videos
  $(".card-box .pic").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  })
  var relatedArr = initState.related;
  if(relatedArr && relatedArr.length > 0){
    // Recommendations shown in the player after playback ends
    $(".bpx-player-ending-related-itemDiv").each(function(idx){
      setVideoIsViewed($(this),".bpx-player-ending-related-item",0,relatedArr[idx].bvid,true,true); // The cover is a div.
      $(".bpx-player-ending-related-item").unbind("click").click(function(e){
        setTimeout(setPageRefreshMethod,3000);
      })
    });
    // Recommendations shown in the player after playback ends
    $(".bpx-player-video-wrap video").unbind("ended").bind("ended",function(e){
      setTimeout(function(){
        var itemDivArr = $(".bpx-player-ending-related-itemDiv");
        if(itemDivArr.length == 0){
          var itemArr = $(".bpx-player-ending-related-item");
          for(var i = 0 ; i < itemArr.length ;i++){
            var divObj = $("<div class='bpx-player-ending-related-itemDiv'></div>");
            divObj.append(itemArr[i]);
            $(".bpx-player-ending-related").append(divObj);
          }
        }
        $(".bpx-player-ending-related-itemDiv").each(function(idx){
          setVideoIsViewed($(this),".bpx-player-ending-related-item",0,relatedArr[idx].bvid,true,true); // The cover is a div.
          $(".bpx-player-ending-related-item").unbind("click").click(function(e){
            setTimeout(setPageRefreshMethod,3000);
          })
        });
      },2000);
    })
  }
  setBtnView();
  $(".video-pod__item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,3000);
  })
  $(".slide-item").unbind("click").click(function(e){
    setTimeout(setPageRefreshMethod,3000);
  })
  $(".view-mode").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".card-box").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".rec-footer").unbind("click").click(function(){
    setTimeout(setMethod,2000);
  })
}

var setFestivalVideoPage = function(){
  var refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    // Place Refresh to the right of the note button's more menu.
    $(".video-toolbar-content_right").append("<a class='btnRefresh' title='如果列表没出现已看/未看标识，请手动点击这个按钮进行刷新'>刷新↗</a>");
    $(".btnRefresh").click(function(){
      setPageRefreshMethod();
    })
  }
  var initState = unsafeWindow.__INITIAL_STATE__;
  if(!initState){
    return;
  }
  var videoInfo = initState.videoInfo;
  if(videoInfo){
    var bvid = initState.videoInfo.bvid;
    setVideoIsViewed($(".video-toolbar-content"),".video-toolbar-content_left",0,bvid,true);
  }

  // Collection
  var sectionArr = initState.videoSections;
  if(sectionArr && sectionArr.length > 0){
    var epoArr = sectionArr[0].episodes;
    for(var i = 1 ; i < sectionArr.length;i++){
      epoArr = epoArr.concat(sectionArr[i].episodes);
    }
    $(".video-episode-card").each(function(idx){
      var targetObj = $(this).find(".video-episode-card__cover:first");
      if(targetObj.length > 0){
        // With a cover.
        setVideoIsViewed(targetObj,".activity-image-card__image",0,epoArr[idx].bvid);// The cover image is a div.
      }else{
        // Title only.
        setVideoIsViewed($(this),".video-episode-card__info-title",0,epoArr[idx].bvid,true,true);
      }
    })
    $(".video-episode-card").unbind("click").click(function(e){
      setTimeout(setPageRefreshMethod,3000);
    })
  }
  // Related videos
  var recommendArr = initState.recommendList.relate_video;
  if(recommendArr){
    $(".recommend-video-card").each(function(idx){
      setVideoIsViewed($(this),".activity-image-card__image",0,recommendArr[idx].bvid); // The cover image is a div.
    });
    // Playback can end without a recommendation list.
  }
  setBtnView();
}

var setHistoryPage = function(){
  var refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    // History toolbar.
    $(".breadcrumbs__top .right").prepend(btnRefresh);
    $(".breadcrumbs__top .right").prepend(btnSetAllViewed);
  }
  // Video cards
  $(".bili-video-card__cover").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  setBtnView();
  $(document).unbind('keyup').keyup(function(event){
    if(event.keyCode ==13){
      setTimeout(setPageRefreshMethod,2000);
    }
  });
  $(".radio-filter__item").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".lists-view-mode").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".search-btn").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".batch-manage-btn").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
}

// Watch later player
var setListPlayPage = function(){
  var refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    // Place Refresh to the right of the note button's more menu.
    $(".video-toolbar-right").append(btnRefresh);
    btnRefresh.text("刷新↗");
  }
  var initState = unsafeWindow.__INITIAL_STATE__;
  if(!initState){
    return;
  }
  // A multi-part video is stored as bvid-part.
  var bvid = initState.bvid;
  var videos = initState.videoData.videos; // Part count.
  if(videos > 1){
    bvid = bvid + "-"+initState.p;
  }
  setVideoIsViewed($(".video-info-meta"),".pubdate-ip",0,bvid,true);
  // Overflow popup, when the info bar has one.
  setVideoIsViewed($(".overflow-panel"),".pubdate-ip",0,bvid,true);

  // Watch later queue
  var epoArr = initState.resourceList;
  let eachBvid = null;
  let listClass = ".actionlist-item-inner" ; // Old item class. Some pages still use it.
  if($(listClass).length == 0){
    listClass = ".action-list-item-wrap"; // Current item class.
  }
  $(listClass+" .main").each(function(idx){
    if(typeof epoArr[idx].bv_id == "undefined"){
      // Current pages send bvid.
      eachBvid = epoArr[idx].bvid;
    }else{
      // Older pages still send bv_id.
      eachBvid = epoArr[idx].bv_id;
    }
    setVideoIsViewed($(this),coverItemClass,0,eachBvid);
    var multipObj = $(this).parent().children(".multip-list:first");
    if(multipObj.length > 0){
      // This item has a part list.
      $(multipObj[0]).children(".multip-list-item").each(function(idx2){
        if(epoArr[idx].pages[idx2].p){
          // Current part index is p.
          setVideoIsViewed($(this),".left-part",0,eachBvid+"-"+epoArr[idx].pages[idx2].p,true);
        }else{
          // Older pages still send page.
          setVideoIsViewed($(this),".left-part",0,eachBvid+"-"+epoArr[idx].pages[idx2].page,true);
        }
        $(this).unbind("click").click(function(){
          setTimeout(setPageRefreshMethod,2000);
        })
      })
    }
    $(this).unbind("click").click(function(){
      setTimeout(setPageRefreshMethod,2000);
    })
  })
  // Related videos
  $(".pic-box").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  $(".del-btn").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  setBtnView();
}

const setWatchlaterPage = function(){
  let refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    $(".list-header-options").prepend(btnRefresh);
    $(".list-header-options").prepend(btnSetAllViewed);
  }
  // Video cards
  $(".bili-video-card__cover").each(function(){
    setVideoIsViewed($(this),coverItemClass,3);
  });
  setBtnView();
  $(document).unbind('keyup').keyup(function(event){
    if(event.keyCode ==13){
      setTimeout(setPageRefreshMethod,2000);
    }
  });
  $(".list-header-filter__btn").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".watchlater-list-title-sort").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".search-btn").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".menu-popover__panel-item").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".action-btn").unbind("click").click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
}

// Bilibili fetches the next dynamics page when a scroll event lands at the bottom.
// While read posts are hidden, the script fetches only when the caught-up bar's button is clicked, one page per click, so every request follows a click.
// Hiding read posts shrinks the page, so the click sends the event and puts the scroll position back in the same turn.
var DYN_UNWATCHED_KEY = "BiliDynVideoUnwatchedOnly";
var DYN_LIST_WAIT_CAP = 10;
var DYN_LOAD_TIMEOUT = 8000;
var dynUnwatchedOnly = GM_getValue(DYN_UNWATCHED_KEY, false) === true;
var dynListWaits = 0;
var dynListWaitTimer = null;
var dynLoadKicking = false;
var dynLoadFrom = -1; // Item count when the button was clicked; -1 when no click is waiting for its page.
var dynLoadTimer = null;
var dynLoadNote = "";
var dynSeenCount = -1;
var dynListObserver = null;
var dynObservedList = null;
var dynObserveTimer = null;

var isDynFeed = function(){
  return location.hostname === "t.bilibili.com";
}

var dynFeedEnded = function(){
  var empty = $(".bili-dyn-list-empty");
  return empty.length > 0 && empty.css("display") !== "none";
}

var dynFeedLoading = function(){
  var loading = $(".bili-dyn-list-loading");
  return loading.length > 0 && loading.css("display") !== "none";
}

// A post counts as read once its bottom edge scrolls above the viewport.
// Posts read on this page stay expanded until the next load or tab switch, so the content does not jump while scrolling.
var dynReadThisPage = new Set();
var dynReadScheduled = false;

// A video post is keyed by its BV id, so it shares one read mark wherever that video is posted.
// A repost is keyed by the post it reposts, so the original and every repost of it share one read mark.
// Other posts carry no id in the DOM. The id comes from the data prop of the .bili-dyn-item Vue 2 component.
var getDynReadId = function(item){
  var href = $(item).find("a.bili-dyn-card-video").first().attr("href") || "";
  var match = href.match(/\/video\/(?:BV|bv)([0-9A-Za-z]{10})/);
  if(match){
    return match[1];
  }
  var card = item.querySelector(".bili-dyn-item");
  var data = card && card.__vue__ && card.__vue__.$props && card.__vue__.$props.data;
  if(!data){
    return null;
  }
  // A deleted original has id_str "0" or none.
  var id = data.orig && data.orig.id_str && data.orig.id_str !== "0" ? data.orig.id_str : data.id_str;
  return id ? "dyn" + id : null;
}

var tagDynRead = function(){
  $(".bili-dyn-list__item").each(function(){
    var id = getDynReadId(this);
    var read = id !== null && getBvIsRead(id);
    this.classList.toggle("bili-dyn-read", read);
    this.classList.toggle("bili-dyn-read-new", read && dynReadThisPage.has(id));
  });
}

var markDynReadPast = function(){
  dynReadScheduled = false;
  $(".bili-dyn-list__item").each(function(){
    if(this.classList.contains("bili-dyn-read") || this.offsetHeight === 0 || this.getBoundingClientRect().bottom > 0){
      return;
    }
    var id = getDynReadId(this);
    if(!id || !saveGMReadList(id)){
      return;
    }
    dynReadThisPage.add(id);
    this.classList.add("bili-dyn-read", "bili-dyn-read-new");
  });
}

var scheduleDynReadMark = function(){
  if(dynLoadKicking || dynReadScheduled){
    return;
  }
  dynReadScheduled = true;
  requestAnimationFrame(markDynReadPast);
}

var clearDynRead = function(){
  if(!confirm("清除所有动态的已读记录？")){
    return;
  }
  clearAllBiliReadData();
  dynReadThisPage.clear();
  if(setMethod){
    setMethod();
  }
}

// A post whose author, title or text contains a block word collapses to one line until clicked.
// Matching is a case-insensitive substring test with no simplified/traditional conversion.
var DYN_BLOCK_WORDS_KEY = "BiliDynBlockWords";
var dynBlockWords = GM_getValue(DYN_BLOCK_WORDS_KEY, []);

var parseBlockWords = function(text){
  var words = [];
  var seen = new Set();
  text.split("\n").forEach(function(line){
    var word = line.trim();
    if(word && !seen.has(word.toLowerCase())){
      seen.add(word.toLowerCase());
      words.push(word);
    }
  });
  return words;
}

var findBlockWord = function(text, words){
  var lower = text.toLowerCase();
  for(var i = 0; i < words.length; i++){
    if(lower.indexOf(words[i].toLowerCase()) > -1){
      return words[i];
    }
  }
  return null;
}

var tagDynBlocked = function(){
  $(".bili-dyn-list__item").each(function(){
    var word = null;
    if(dynBlockWords.length > 0 && !this.classList.contains("bili-dyn-unblocked")){
      var author = $(this).find(".bili-dyn-item__header .bili-dyn-title__text").text();
      var content = $(this).find(".bili-dyn-content").text();
      word = findBlockWord(author + "\n" + content, dynBlockWords);
    }
    this.classList.toggle("bili-dyn-blocked", word !== null);
    if(word === null){
      this.removeAttribute("data-bili-blocked");
    }else{
      this.setAttribute("data-bili-blocked", word);
    }
  });
}

var openBlockPanel = function(){
  if($(".bili-block-panel").length > 0){
    return;
  }
  var panel = $("<div class='bili-block-panel'><b>屏蔽词</b><p>每行一个，不分大小写。作者、标题或正文含有屏蔽词的动态会折叠成一行，点击可展开。简体和繁体不互通，需要的话两种都写。</p><textarea></textarea><div class='bili-block-panel__actions'><a class='bili-block-cancel'>取消</a><a class='bili-block-save'>保存</a></div></div>");
  panel.find("textarea").val(dynBlockWords.join("\n"));
  panel.find(".bili-block-cancel").on("click", function(){
    panel.remove();
  });
  panel.find(".bili-block-save").on("click", function(){
    dynBlockWords = parseBlockWords(panel.find("textarea").val());
    GM_setValue(DYN_BLOCK_WORDS_KEY, dynBlockWords);
    panel.remove();
    if(setMethod){
      setMethod();
    }
  });
  $("body").append(panel);
  panel.find("textarea").trigger("focus");
}

var resetDynLoad = function(){
  clearTimeout(dynListWaitTimer);
  dynListWaitTimer = null;
  dynListWaits = 0;
  clearTimeout(dynLoadTimer);
  dynLoadTimer = null;
  dynLoadFrom = -1;
  dynLoadNote = "";
  dynSeenCount = -1;
}

// Before the first page arrives the list may not exist yet, so the filter is applied again later. This sends no request.
var waitDynList = function(){
  if(dynListWaitTimer || dynListWaits >= DYN_LIST_WAIT_CAP){
    return;
  }
  dynListWaits++;
  dynListWaitTimer = setTimeout(function(){
    dynListWaitTimer = null;
    if(dynUnwatchedOnly && isDynFeed() && setMethod){
      setMethod();
    }
  }, 1500);
}

var requestDynLoad = function(){
  var scroller = document.scrollingElement || document.documentElement;
  var previous = scroller.scrollTop;
  dynLoadKicking = true;
  scroller.scrollTop = scroller.scrollHeight;
  window.dispatchEvent(new Event("scroll"));
  scroller.scrollTop = previous;
  dynLoadKicking = false;
}

var loadDynPage = function(){
  if(dynLoadFrom >= 0 || dynFeedLoading()){
    return;
  }
  dynLoadFrom = $(".bili-dyn-list__item").length;
  dynLoadNote = "";
  requestDynLoad();
  dynLoadTimer = setTimeout(function(){
    dynLoadTimer = null;
    dynLoadFrom = -1;
    dynLoadNote = "没有加载到更早的动态，可以再试一次";
    if(setMethod){
      setMethod();
    }
  }, DYN_LOAD_TIMEOUT);
  renderDynCaughtUp(true);
}

// Hidden items have an offsetHeight of 0. Blocked items stay one line high, so they are counted apart.
var dynPageNote = function(from){
  var added = $(".bili-dyn-list__item").slice(from);
  var blocked = added.filter(".bili-dyn-blocked").length;
  var shown = added.filter(function(){
    return this.offsetHeight > 0 && !this.classList.contains("bili-dyn-blocked");
  }).length;
  if(shown > 0){
    return "";
  }
  return "刚加载的 " + added.length + " 条都已读" + (blocked > 0 ? "或已屏蔽" : "");
}

var renderDynCaughtUp = function(visible){
  var bar = $(".bili-dyn-caught-up");
  if(!visible){
    bar.remove();
    return;
  }
  var items = $(".bili-dyn-list__items").first();
  if(bar.length === 0){
    bar = $("<div class='bili-dyn-caught-up'><span class='bili-dyn-caught-up__text'></span><a class='btnDynLoadMore' title='加载一页更早的动态，已读的继续隐藏。'></a></div>");
    bar.find(".btnDynLoadMore").on("click", function(e){
      e.preventDefault();
      e.stopPropagation();
      loadDynPage();
      return false;
    });
  }
  if(!bar.prev().is(items)){
    items.after(bar);
  }
  bar.find(".bili-dyn-caught-up__text").text("新动态已看完" + (dynLoadNote ? " · " + dynLoadNote : ""));
  var busy = dynLoadFrom >= 0;
  bar.find(".btnDynLoadMore").toggleClass("is-busy", busy).text(busy ? "加载中…" : "加载更早的动态");
}

var observeDynList = function(){
  if(!isDynFeed()){
    if(dynListObserver){
      dynListObserver.disconnect();
      dynListObserver = null;
      dynObservedList = null;
    }
    return;
  }
  var items = document.querySelector(".bili-dyn-list__items");
  if(!items || dynObservedList === items){
    return;
  }
  if(dynListObserver){
    dynListObserver.disconnect();
  }
  dynObservedList = items;
  dynListObserver = new MutationObserver(function(){
    if(!isDynFeed() || (!dynUnwatchedOnly && dynBlockWords.length === 0)){
      return;
    }
    clearTimeout(dynObserveTimer);
    dynObserveTimer = setTimeout(function(){
      if(setMethod){
        setMethod();
      }
    }, 300);
  });
  dynListObserver.observe(items, {childList: true});
}

var syncDynVideoUnwatched = function(){
  var tabs = $(".bili-dyn-list-tabs").first();
  var tools = $(".bili-dyn-tools");
  if(isDynFeed()){
    tagDynRead();
    tagDynBlocked();
  }
  if(!isDynFeed() || tabs.length === 0){
    tools.remove();
    $(".bili-side-block,.bili-side-unwatched").remove();
    $(".bili-dyn-list").removeClass("bili-unwatched-only");
    renderDynCaughtUp(false);
    resetDynLoad();
    observeDynList();
    return;
  }
  var onBlockClick = function(e){
    e.preventDefault();
    e.stopPropagation();
    openBlockPanel();
    return false;
  };
  var onUnwatchedClick = function(e){
    e.preventDefault();
    e.stopPropagation();
    dynUnwatchedOnly = !dynUnwatchedOnly;
    resetDynLoad();
    GM_setValue(DYN_UNWATCHED_KEY, dynUnwatchedOnly);
    if(setMethod){
      setMethod();
    }
    return false;
  };
  if(tools.length === 0){
    tools = $("<span class='bili-dyn-tools'><a class='btnBlockWords'>屏蔽词</a><a class='btnUnwatchedOnly'></a></span>");
    tools.find(".btnBlockWords").on("click", onBlockClick);
    tools.find(".btnUnwatchedOnly").on("click", onUnwatchedClick);
    tabs.append(tools);
  }
  // The tab bar scrolls away with the list, so the same two buttons also go in Bilibili's fixed sidebar.
  // The sidebar is rendered by Vue and may be replaced, so the buttons are added again when missing.
  var sidebar = $(".bili-dyn-sidebar").first();
  if(sidebar.length > 0 && sidebar.find(".bili-side-block").length === 0){
    var sideBlock = $("<div class='bili-dyn-sidebar__btn bili-side-block'>屏蔽词</div>").on("click", onBlockClick);
    var sideUnwatched = $("<div class='bili-dyn-sidebar__btn bili-side-unwatched'></div>").on("click", onUnwatchedClick);
    sidebar.prepend(sideBlock, sideUnwatched);
  }
  $(".btnBlockWords,.bili-side-block")
    .toggleClass("is-on", dynBlockWords.length > 0)
    .attr("title", "编辑屏蔽词。含有屏蔽词的动态会折叠成一行。");
  var btn = $(".btnUnwatchedOnly,.bili-side-unwatched");
  btn.toggleClass("is-on", dynUnwatchedOnly);
  if(dynUnwatchedOnly){
    btn.text("显示全部");
    btn.attr("title", "当前隐藏已看和已读的动态，点击恢复全部动态。");
  }else{
    btn.text("只看未读");
    btn.attr("title", "隐藏已看和已读的动态。未读的看完后，列表底部的按钮每点一次加载一页更早的动态。滑过的动态会标为已读。");
  }
  observeDynList();
  if(!dynUnwatchedOnly){
    $(".bili-dyn-list").removeClass("bili-unwatched-only");
    renderDynCaughtUp(false);
    resetDynLoad();
    return;
  }
  $(".bili-dyn-list").first().addClass("bili-unwatched-only");
  var count = $(".bili-dyn-list__item").length;
  if(count !== dynSeenCount){
    if(dynLoadFrom >= 0 && count > dynLoadFrom){
      dynLoadNote = dynPageNote(dynLoadFrom);
      clearTimeout(dynLoadTimer);
      dynLoadTimer = null;
      dynLoadFrom = -1;
    }else if(dynLoadFrom < 0){
      dynLoadNote = "";
    }
    dynSeenCount = count;
  }
  if(count === 0){
    renderDynCaughtUp(false);
    waitDynList();
    return;
  }
  dynListWaits = 0;
  renderDynCaughtUp(!dynFeedEnded());
}

const setSpacePage = function(){
  let refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    // Current space header.
    $(".nav-bar__main-left").append(btnRefresh);
    // Old space header.
    $(".n-inner").append(btnRefresh);
  }
  // Pinned video
  $(".i-pin-part .i-pin-has-content").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });

  // Space home cards: picks, the pin, their videos, recent coins, collections, and recent likes.
  // Uploads
  // Cards, grid layout
  $(".small-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Current space header.
  $(".bili-video-card__cover").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });

  // Dynamics
  // Logged-in dynamics: https://t.bilibili.com/
  // Space dynamics: https://space.bilibili.com/xxxx/dynamic
  $(".bili-dyn-content__orig__major").each(function(){
    var coverObj = $(this).find(".bili-awesome-img:first");// Current layout uses a div cover.
    if(coverObj.length > 0){
      setVideoIsViewed($(this),".bili-awesome-img");
    }else{
      setVideoIsViewed($(this),coverItemClass);// The old layout and t.bilibili use an img cover.
    }
  });
  // Cards, list layout
  $(".list-item").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Collection detail after More
  $(".video-card").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  setBtnView();
  syncDynVideoUnwatched();
  $(".bili-dyn-list-tabs__item").unbind("click").click(function(){
    dynReadThisPage.clear();
    setTimeout(setPageRefreshMethod,500);
  })
  $(".bili-dyn-up-list__item").unbind("click").click(function(){
    dynReadThisPage.clear();
    prePageScrollTop = 0;
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".be-pager li").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".search-btn").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(document).unbind('keyup').keyup(function(event){
    if(event.keyCode ==13){
      setTimeout(setPageRefreshMethod,2000);
    }
  });
  $(".n-tab-links a").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".contribution-item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".be-tab-item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $("#submit-video-type-filter a").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".fav-item a").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".more").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".more-btn").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".list-style span").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".nav-tab__item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".radio-filter__item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".vui_button").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".side-nav__item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".lists-view-mode").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".back").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".menu-popover__panel-item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".fav-sidebar-item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
}

var coverItemClass = "img";
var setBtnView = function(){
  $(".btnView").unbind("click").click(function(e){
    var avId = $(this).data("av");
    var view = $(this).data("view");
    // Read the saved state before writing. The same id can show up on more than one card.
    var setIsViewed = false;
    if(view == 0){
      setIsViewed = true;
      $(this).text("已看");
      $(this).attr("title","已看");
      $(this).removeClass("btnNotView");
      $(this).addClass("btnIsView");
      $(this).data("view","1");
    }else{
      $(this).text("未看");
      $(this).removeAttr("title");
      $(this).removeClass("btnIsView");
      $(this).addClass("btnNotView");
      $(this).data("view","0");
      // Leave the playing part unmarked until the video changes.
      if(String(avId) === String(playbackWatchId)){
        autoMarkSuppressedId = String(avId);
      }
    }
    if(setIsViewed && autoMarkSuppressedId === String(avId)){
      autoMarkSuppressedId = null;
    }
    $(".btnView").remove();
    saveGMVideoList(avId,setIsViewed);
    setMethod();
    return false;
  });
}

// Shared by every page. Stop once a button is present, and give up after 8 checks.
var isCheck = true;
var btnCount = 0;
var checkCount = 0;
var checkBtnViewLoad = function(){
  if(!isCheck){
    clearInterval(timer);
    timer = null;
    return;
  }
  btnCount = $(".btnView").length;
  if(btnCount > 0 || checkCount > 5){
    clearInterval(timer);
    timer = null;
  }else{
    setMethod();
  }
  checkCount++;
}

var isView = 0;

var videoArr = null;
var isTextAreaHidden = true;
var setSearchPage = function(){
  var refreshObj = $(".btnRefresh");
  if(refreshObj.length == 0){
    $(".vui_tabs--navbar").append("<a class='btnList' title='显示/隐藏已看ID的数据列表，建议定期复制到其他地方进行保存，避免因事故造成丢失'>显示/隐藏</a>");
    $(".vui_tabs--navbar").append("<a class='btnListSave' title='如果文本框内容有修改，请点击这个按钮进行保存。'>保存列表</a>");
    $(".vui_tabs--navbar").append("<textarea class='viewList'></textarea>");
    $(".search-input-container .flex_center").append(btnRefresh);
    $(".btnList").click(function(){
      if(isTextAreaHidden){
        var keyList = GM_listValues();
        var key = "";
        var str = "";
        for(var i = 0 ; i < keyList.length;i++){
          key = keyList[i];
          if(key.indexOf("BiliViewed_") == 0){
            str += GM_getValue(key,"")+",";
          }
        }
        $(".viewList").val(str);
      }
      isTextAreaHidden = !isTextAreaHidden;
      $(".viewList").toggle();
      $(".btnListSave").toggle();
    })
    $(".btnRefresh").click(function(){
      setPageRefreshMethod();
    })
    $(".btnListSave").click(function(){
      viewVideoList = $(".viewList").val();
      saveTextAreaVideoList(viewVideoList);
      isTextAreaHidden = !isTextAreaHidden;
      $(".viewList").toggle();
      $(".btnListSave").toggle();
    })
  }
  // Bangumi search results
  // Bangumi cover
  $(".media-card").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  // Bangumi episode list
  var itemSpanArr = $(".media-footerClone .p_relativeSpan");
  if(itemSpanArr.length == 0){
    // Clone .media-footer. The original row cannot hold the button.
    $(".media-card-content-footer").each(function(idx){
      var mFooter = $(this).find(".media-footer:first");
      if(mFooter.length == 0){
        return;
      }
      var objOffset = mFooter.offset();
      var cloneObj = $(mFooter).clone();
      $(cloneObj).addClass("media-footerClone");
      $(cloneObj).addClass("media-footerClone_"+idx);
      $(cloneObj).removeClass("media-footer");
      $(this).append(cloneObj);
      // Wrap each cloned card so the button can be positioned.
      var itemArr = $(".media-footerClone_"+idx+" .p_relative");
      for(var i = 0 ; i < itemArr.length ;i++){
        var spanObj = $("<span class='p_relativeSpan'></span>");
        spanObj.append(itemArr[i]);
        $(".media-footerClone_"+idx).append(spanObj);
      }
      // Line the clone up with the original.
      $(".media-footerClone_"+idx).offset(objOffset);
    })
    $(".media-footer").attr("style","opacity:0");// Hide the original layer.
    // A resize invalidates the clone's position, so drop it and rebuild.
    $(window).unbind("resize").resize(function(){
      $(".media-footer").removeAttr("style");
      $(".media-footerClone").remove();
      setTimeout(setMethod,2000);
    })
  }
  $(".p_relativeSpan").each(function(){
    setVideoIsViewed($(this),".vui_button");
  });
  // Variety search results
  // Variety episode list
  $(".seleced-ep").unbind("mouseenter").bind("mouseenter",function(){
    setTimeout(setMethod,500);
  })
  var itemArr = $(".media-footer-select-content-item");
  itemSpanArr = $(".selConSpan");
  var newLength = itemArr.length - itemSpanArr.length;
  if(itemSpanArr.length == 0 || newLength > 0){
    for(var i = itemSpanArr.length ; i < itemArr.length ;i++){
      var spanObj = $("<div class='selConSpan'></div>");
      spanObj.append(itemArr[i]);
      $(".media-footer-select-content").append(spanObj);
    }
  }
  $(".selConSpan").each(function(){
    setVideoIsViewed($(this),".media-footer-select-content-item",0,null,true,true);
  });
  // Keep Show More at the end of the list after episodes are wrapped.
  $(".media-footer-select-content-more").each(function(){
    $(this).appendTo($(this).parent());
  })
  // Uploader videos and ordinary results
  $(".bili-video-card__wrap").each(function(){
    setVideoIsViewed($(this),coverItemClass);
  });
  setBtnView();
  $(document).unbind('keyup').keyup(function(event){
    if(event.keyCode ==13){
      setTimeout(setPageRefreshMethod,2000);
    }
  });
  $(".vui_tabs--nav-item").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
  $(".vui_button").unbind('click').click(function(){
    setTimeout(setPageRefreshMethod,2000);
  })
}

// Returns the id with the leading BV removed, or null when the card cannot be marked.
// targetAppend: element that contains the link and receives the button.
// coverClass: cover element required on the card.
// playType: 0 normal or bangumi, 1 old watch-later path, 2 bangumi id passed in, 3 watch-later list URL.
// videoid: use this id instead of reading a link from targetAppend.
// noAppendTarget: put the button on the cover. Used on the player page.
// isBefore: insert the button before the target instead of appending it inside.
// findALast: use the last link in targetAppend.
// findCoverClassLast: use the last cover match.
var bvid = null;
// A progress bar means Bilibili already recorded playback. One query per card, and a write only for a new id.
var markProgressAsViewed = function(root, id){
  if(!id || getBvIsViewed(id) || root.find(".bili-cover-card__progress").length === 0){
    return false;
  }
  return saveGMVideoList(id, true);
};
var setVideoIsViewed = function(targetAppend,coverClass,playType,videoid,noAppendTarget,isBefore,findALast,findCoverClassLast){
  var coverObj = null;
  if(findCoverClassLast){
    coverObj = targetAppend.find(coverClass+":last");
  }else{
    coverObj = targetAppend.find(coverClass+":first");
  }
  if(coverObj.length == 0){
    return null;
  }
  var btnView = null;
  if(noAppendTarget){
    if(isBefore){
      btnView = coverObj.parent().children(".btnView:first");
    }else{
      btnView = coverObj.children(".btnView:first");
    }
  }else{
    btnView = targetAppend.children(".btnView:first");
  }
  if(btnView.length > 0){
    var existingId = btnView.data("av");
    if(btnView.data("view") == 0 && (getBvIsViewed(existingId) || markProgressAsViewed(targetAppend, existingId))){
      btnView.text("已看");
      btnView.attr("title","已看");
      btnView.data("view", 1);
      btnView.removeClass("btnNotView");
      btnView.addClass("btnIsView");
    }
    return null;
  }
  if(videoid != null && playType != 2){
    bvid = videoid;
  }else{
    if(playType == 2){
      // playType 2 passes the page URL in videoid.
      bvid = videoid;
      playType = 0;
    }else{
      var aObj = null;
      if(findALast){
        aObj = targetAppend.find("a:last");
      }else{
        aObj = targetAppend.find("a:first");
      }
      if(aObj.length == 0){
        return null;
      }
      bvid = aObj.attr("href");
    }
    if(bvid == null){
      return null;
    }
    if(playType == 1){
      // Old watch-later path.
      bvid = bvid.replace("//www.bilibili.com/medialist/play/watchlater/","");
    }else if(playType == 3){
      // Watch later list: /list/watchlater?bvid=BVxxxxxxx&oid=xxxxxxx
      bvid = getBvidFromUrl(bvid);
      if(!bvid){
        return;
      }
    }else{
      // Short link.
      bvid = bvid.replace("//b23.tv/","");
      // Course card on the home page.
      bvid = bvid.replace("//m.bilibili.com/cheese/play/","");
      // Ordinary video.
      bvid = bvid.replace("//www.bilibili.com/video/","").replace("/video/","");
      // Bangumi.
      bvid = bvid.replace("//www.bilibili.com/bangumi/play/","").replace("/bangumi/play/","");
      // Course.
      bvid = bvid.replace("//www.bilibili.com/cheese/play/","").replace("/cheese/play/","");
    }
    bvid = bvid.replace("https:","");
    var slashIndex = bvid.indexOf("/");
    if(slashIndex > -1){
      bvid = bvid.substring(0,slashIndex);
    }
    if(bvid.length == 0){
      return null;
    }
    slashIndex = bvid.indexOf("?");
    if(slashIndex > -1){
      bvid = bvid.substring(0,slashIndex);
    }
    bvid = bvid.replace("/","");
  }
  if(bvid.startsWith("av")){
    // av id to BV.
    bvid = bvid.substr(2);
    bvid = avToBv.encode(bvid);
    bvid = bvid.substr(2);
  }else if(bvid.startsWith("BV") || bvid.startsWith("bv")){
    bvid = bvid.substr(2);
  }else if(bvid.startsWith("ep") || bvid.startsWith("ss")){
    // Bangumi ep/ss ids are stored as they are.
  }else{
    return null;
  }
  markProgressAsViewed(targetAppend, bvid);
  if(noAppendTarget){
    targetAppend = coverObj;
  }
  if(getBvIsViewed(bvid)){
    if(isBefore){
      targetAppend.before("<a class='btnView btnIsView' title='已看' data-view='1' data-av='"+bvid+"'>已看</a>");
    }else{
      targetAppend.append("<a class='btnView btnIsView' title='已看' data-view='1' data-av='"+bvid+"'>已看</a>");
    }
  }else{
    if(isBefore){
      targetAppend.before("<a class='btnView btnNotView' data-view='0' data-av='"+bvid+"'>未看</a>");
    }else{
      targetAppend.append("<a class='btnView btnNotView' data-view='0' data-av='"+bvid+"'>未看</a>");
    }
  }
  return bvid;
}

var getBvidFromUrl = function(url) {
    const regex = /bvid=([^&]+)/;
    const match = url.match(regex);
    return match ? match[1] : null;
}

// Storage is split into small groups so one GM entry does not hold every id.
var getGroupId = function(bvid) {
  bvid = bvid + "";
  if (bvid.length < 5) { // Shortest id is ss100.
    return null;
  }

  if (bvid.startsWith("dyn")) {
    // Dynamics post, read status only: dyn plus its last digit.
    return "dyn" + bvid.slice(-1);
  } else if (bvid.startsWith("ep")) {
    // Bangumi episode: ep plus its last digit.
    return "ep" + bvid.slice(-1);
  } else if (bvid.startsWith("ss")) {
    // Bangumi season: ss plus its last digit.
    return "ss" + bvid.slice(-1);
  } else if (bvid.length === 10) {
    // BV id: second character.
    return bvid.substr(1, 1);
  } else if (bvid.length > 10 && bvid.indexOf("-") === 10) {
    // Multi-part id (bv-N): second character.
    return bvid.substr(1, 1);
  }

  return null;
};

var viewVideoMap = {};
var getBvIsViewed = function(bvid){
  const groupId = getGroupId(bvid);
  if (!groupId) {
    return false;
  }
  if(!viewVideoMap[groupId]){
    const storedData = GM_getValue("BiliViewed_" + groupId, null);
    viewVideoMap[groupId] = storedData ? new Set(storedData) : new Set();
  }
  return viewVideoMap[groupId].has(bvid);
}

var saveGMVideoList = function(bvid,isViewed){
  const groupId = getGroupId(bvid);
  if (!groupId) {
    return false;
  }
  if (!viewVideoMap[groupId]) {
    const storedData = GM_getValue("BiliViewed_" + groupId, null);
    viewVideoMap[groupId] = storedData ? new Set(storedData) : new Set();
  }
  const videoSet = viewVideoMap[groupId];

  if(isViewed){
    videoSet.add(bvid);
  }else{
    videoSet.delete(bvid);
  }
  // GM storage can hold an array, not a Set.
  const videoArr = Array.from(videoSet);
  GM_setValue("BiliViewed_" + groupId, videoArr);
  return true;
}

// Group the pasted ids with the same key getGroupId uses.
var saveTextAreaVideoList = function(viewVideoList){
  // An empty list clears every saved id.
  if (!viewVideoList || viewVideoList.trim() === "") {
    clearAllBiliViewedData();
    return;
  }

  // Commas and newlines are both separators.
  var videoArr = viewVideoList.replaceAll("\n", ",").split(",");
  var groupMap = {};

  for (var bvid of videoArr) {
    bvid = bvid.trim();
    if (bvid.length < 6) {
      continue;
    }

    var gid = getGroupId(bvid);
    if (!gid) {
      continue;
    }

    if (!groupMap[gid]) {
      groupMap[gid] = new Set();
    }
    groupMap[gid].add(bvid);
  }

  clearAllBiliViewedData();

  for (var key in groupMap) {
    var storedIds = Array.from(groupMap[key]);
    GM_setValue("BiliViewed_" + key, storedIds);
  }

  updateViewVideoMap(groupMap);
}

var clearAllBiliViewedData = function() {
  var keyList = GM_listValues();
  for (var key of keyList) {
    if (key.indexOf("BiliViewed_") === 0) {
      GM_deleteValue(key);
    }
  }
  viewVideoMap = {};
};

var updateViewVideoMap = function(groupMap) {
  viewVideoMap = {};
  for (var key in groupMap) {
    viewVideoMap[key] = new Set(groupMap[key]);
  }
};

// Read status uses the same grouping under its own prefix, so the watched list export and clear leave it alone.
var readVideoMap = {};
var getBvIsRead = function(bvid){
  const groupId = getGroupId(bvid);
  if (!groupId) {
    return false;
  }
  if (!readVideoMap[groupId]) {
    readVideoMap[groupId] = new Set(GM_getValue("BiliRead_" + groupId, []));
  }
  return readVideoMap[groupId].has(bvid);
}

// Reload the group before writing so another open feed tab's marks are not overwritten.
var saveGMReadList = function(bvid){
  const groupId = getGroupId(bvid);
  if (!groupId) {
    return false;
  }
  const readSet = new Set(GM_getValue("BiliRead_" + groupId, []));
  readSet.add(bvid);
  GM_setValue("BiliRead_" + groupId, Array.from(readSet));
  readVideoMap[groupId] = readSet;
  return true;
}

var clearAllBiliReadData = function() {
  for (var key of GM_listValues()) {
    if (key.indexOf("BiliRead_") === 0) {
      GM_deleteValue(key);
    }
  }
  readVideoMap = {};
};

// AV to BV. https://github.com/Coxxs/bvid/blob/master/bvid.js
var avToBv = (function () {
  var table = 'fZodR9XQDSUm21yCkr6zBqiveYah8bt4xsWpHnJE7jL5VG3guMTKNPAwcF'
  var tr = {}
  for (var i = 0; i < 58; i++) {
    tr[table[i]] = i
  }
  var s = [11, 10, 3, 8, 4, 6]
  var r = ['B', 'V', '1', '', '', '4', '', '1', '', '7', '', '']
  var xor = 177451812
  var add = 8728348608

 function encode(x) {
    if (x <= 0 || x >= 1e9) {
      return null
    }
    x = (x ^ xor) + add
    var result = r.slice()
    for (var i = 0; i < 6; i++) {
      result[s[i]] = table[Math.floor(x / 58 ** i) % 58]
    }
    return result.join('')
  }
  return { encode }
})()
